import mpegts from "mpegts.js";
import { useEffect, useRef, useState } from "react";

/** Match server PREBUFFER (~3 MB) so playback does not race the encode edge. */
const STASH_KB = 3072;
const MAX_RECOVERIES = 2;

/**
 * Click-to-start live MPEG-TS preview (`promo.ts` — same URL ETV uses).
 * Avoids auto-starting an ffmpeg encode for every channel card.
 *
 * Progressive pump stays open for the whole encode: `lazyLoad` must stay off
 * or mpegts.js aborts the HTTP body after the first stash and the next buffer
 * underrun leaves MSE in a permanent `appendBuffer` / media.error state.
 */
export function LivePromoPreview(props: { src: string; channelLabel: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<mpegts.Player | null>(null);
  const recoveriesRef = useRef(0);
  const activeRef = useRef(false);
  const recoveringRef = useRef(false);
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      teardownPlayer();
    };
  }, []);

  function teardownPlayer() {
    const player = playerRef.current;
    playerRef.current = null;
    if (player) {
      try {
        player.pause();
        player.unload();
        player.detachMediaElement();
        player.destroy();
      } catch {
        // ignore
      }
    }

    const v = videoRef.current;
    if (!v) return;

    try {
      v.pause();
      v.removeAttribute("src");
      v.load();
    } catch {
      // ignore
    }
  }

  async function attachPlayer() {
    const v = videoRef.current;
    if (!v) {
      throw new Error("Preview player missing");
    }

    if (!mpegts.isSupported()) {
      throw new Error("MPEG-TS playback is not supported in this browser");
    }

    // Workers reject relative URLs — resolve against the page origin.
    const url = new URL(props.src, window.location.href).href;

    const player = mpegts.createPlayer(
      {
        type: "mse",
        // Progressive growing file that eventually EOF's — not a live edge.
        // isLive + lazyLoad aborts the pump mid-encode and panics MSE.
        isLive: false,
        url,
      },
      {
        enableWorker: true,
        enableStashBuffer: true,
        stashInitialSize: STASH_KB,
        // Keep the HTTP body open while ffmpeg is still appending packets.
        lazyLoad: false,
        autoCleanupSourceBuffer: true,
        fixAudioTimestampGap: true,
      },
    );

    playerRef.current = player;
    player.attachMediaElement(v);

    player.on(mpegts.Events.ERROR, (type, detail, info) => {
      void onPlayerError(type, detail, info);
    });

    player.load();
    await v.play();
  }

  async function onPlayerError(type: string, detail: string, info: unknown) {
    if (!activeRef.current || recoveringRef.current) return;

    const msg =
      info && typeof info === "object" && "msg" in info
        ? String((info as { msg?: string }).msg)
        : detail || type || "playback error";

    if (recoveriesRef.current < MAX_RECOVERIES) {
      recoveriesRef.current += 1;
      recoveringRef.current = true;
      setRecovering(true);
      setError("");
      teardownPlayer();

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });

      if (!activeRef.current) {
        recoveringRef.current = false;
        setRecovering(false);
        return;
      }

      try {
        await attachPlayer();
        recoveringRef.current = false;
        setRecovering(false);
        return;
      } catch (err) {
        recoveringRef.current = false;
        setRecovering(false);
        setError(err instanceof Error ? err.message : String(err));
        teardownPlayer();
        return;
      }
    }

    recoveringRef.current = false;
    setRecovering(false);
    setError(
      `Live preview failed for ${props.channelLabel} (${msg}). Check server logs / upcoming media paths.`,
    );
  }

  async function startPreview() {
    setError("");
    setRecovering(false);
    recoveriesRef.current = 0;
    setStarting(true);
    setActive(true);
    activeRef.current = true;

    // Wait until React mounts <video> before attaching the player.
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    try {
      await attachPlayer();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      teardownPlayer();
      activeRef.current = false;
      setActive(false);
    } finally {
      setStarting(false);
    }
  }

  function stopPreview() {
    activeRef.current = false;
    recoveringRef.current = false;
    teardownPlayer();
    setActive(false);
    setStarting(false);
    setRecovering(false);
    setError("");
    recoveriesRef.current = 0;
  }

  if (!active) {
    return (
      <div className="live-preview idle">
        <button type="button" onClick={() => void startPreview()}>
          Preview live
        </button>
        <span className="muted">Starts a live encode for this channel</span>
      </div>
    );
  }

  return (
    <div className="live-preview active">
      <div className="row">
        <div className="row flex-1">
          <span className="muted small">Live preview</span>
          {starting && <span className="badge gen">Starting encode…</span>}
          {recovering && <span className="badge warn">Reconnecting…</span>}
        </div>
        <button
          type="button"
          className="link-button muted small"
          onClick={stopPreview}
        >
          Stop preview
        </button>
      </div>
      <video
        ref={videoRef}
        controls
        playsInline
        autoPlay
        onError={() => {
          if (!activeRef.current || recovering) return;

          void onPlayerError("MediaError", "MEDIA_ELEMENT_ERROR", {
            msg: "HTMLMediaElement error",
          });
        }}
      />
      {error && <div className="error">{error}</div>}
    </div>
  );
}
