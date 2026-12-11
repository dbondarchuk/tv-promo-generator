import { cn } from "@/lib/cn";
import type {
  AppSettings,
  GraphicsImageSource,
  HardwareAcceleration,
  PromoDeliveryMode,
  PromoItemCount,
  ShowVoiceDetail,
  VaapiDriver,
  ValidateSettingsResult,
  VideoCodec,
  VoiceProvider,
  VoPrewarmMode,
} from "@promo/shared";
import {
  CHANNEL_LANGUAGES,
  GRAPHICS_IMAGE_SOURCE_LABELS,
  GRAPHICS_IMAGE_SOURCES,
  PROMO_DELIVERY_MODE_LABELS,
  PROMO_DELIVERY_MODES,
  PROMO_ITEM_COUNTS,
  SHOW_VOICE_DETAIL_LABELS,
  SHOW_VOICE_DETAILS,
  VO_PREWARM_MODE_LABELS,
  VO_PREWARM_MODES,
  VOICE_PROVIDER_LABELS,
  VOICE_PROVIDERS,
} from "@promo/shared";
import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { FloatingDirtyBar } from "../components/FloatingDirtyBar";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  PageHeader,
  SelectField,
  SwitchRow,
} from "../components/ui";

const HW: HardwareAcceleration[] = [
  "None",
  "Nvenc",
  "Qsv",
  "Vaapi",
  "Amf",
  "VideoToolbox",
];

const DRIVERS: VaapiDriver[] = [
  "Default",
  "iHD",
  "i965",
  "RadeonSI",
  "Nouveau",
];

const CODECS: VideoCodec[] = ["H264", "Hevc"];

function usesPiper(provider: VoiceProvider): boolean {
  return provider === "auto" || provider === "piper";
}

function cloneSettings(value: AppSettings): AppSettings {
  return JSON.parse(JSON.stringify(value)) as AppSettings;
}

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [baseline, setBaseline] = useState<AppSettings | null>(null);
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [validation, setValidation] = useState<ValidateSettingsResult | null>(
    null,
  );

  const dirty = useMemo(() => {
    if (!settings || !baseline) return false;

    return JSON.stringify(settings) !== JSON.stringify(baseline);
  }, [settings, baseline]);

  useEffect(() => {
    api
      .getSettings()
      .then((next) => {
        const copy = cloneSettings(next);
        setSettings(copy);
        setBaseline(cloneSettings(copy));
      })
      .catch((e) => setError(String(e.message || e)));
  }, []);

  useEffect(() => {
    if (dirty) setMessage("");
  }, [dirty]);

  function discard() {
    if (!baseline) return;

    setSettings(cloneSettings(baseline));
    setSaveError(null);
    setValidation(null);
  }

  function patch<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
    setValidation(null);
  }

  async function save() {
    if (!settings) return;

    setSaving(true);
    setMessage("");
    setError("");
    setSaveError(null);
    try {
      const saved = await api.saveSettings(settings);
      const next = cloneSettings(saved);
      setSettings(next);
      setBaseline(cloneSettings(next));
      setMessage("Settings saved.");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  async function onValidate() {
    if (!settings) return;

    setValidating(true);
    setError("");
    setMessage("");
    try {
      const result = await api.validateSettings(settings);
      setValidation(result);
      setMessage(
        result.ok ? "All checks passed." : "Some checks failed — see below.",
      );
    } catch (err) {
      setValidation(null);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setValidating(false);
    }
  }

  async function onReset() {
    if (
      !window.confirm("Reset all settings to defaults? This cannot be undone.")
    ) {
      return;
    }

    setResetting(true);
    setMessage("");
    setError("");
    setValidation(null);
    try {
      const next = cloneSettings(await api.resetSettings());
      setSettings(next);
      setBaseline(cloneSettings(next));
      setSaveError(null);
      setMessage("Settings reset to defaults.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setResetting(false);
    }
  }

  if (!settings) {
    return (
      <p className="text-sm text-muted-foreground">
        {error || "Loading settings…"}
      </p>
    );
  }

  function textField<K extends keyof AppSettings>(
    key: K,
    label: string,
    opts?: { type?: string; placeholder?: string },
  ) {
    return (
      <Field label={label}>
        <Input
          type={opts?.type ?? "text"}
          value={String(settings![key] ?? "")}
          placeholder={opts?.placeholder}
          onChange={(e) => {
            const raw = e.target.value;
            const value =
              opts?.type === "number" ? Number(raw) : (raw as AppSettings[K]);

            patch(key, value as AppSettings[K]);
          }}
        />
      </Field>
    );
  }

  return (
    <div className={cn("space-y-6", dirty || saveError ? " pb-24" : "")}>
      <PageHeader
        title="Settings"
        description={
          <>
            Stored in <code>config/settings.json</code>. Port, cache, config
            path, log level, and ffmpeg are set via environment only. Leave
            timezone empty to use <code>TIME_ZONE</code> / <code>TZ</code>.
          </>
        }
      />

      <Card>
        <CardHeader
          title="ErsatzTV"
          description="Connection, paths, and how promos are delivered to ErsatzTV."
        />
        <CardBody>
          <div className="settings-grid">
            {textField("etvUrl", "ErsatzTV URL")}
            {textField("etvApiKey", "API key (X-Etv-Api-Key)")}
            {textField("etvDatabase", "ersatztv.sqlite3 path")}
            {textField("libraryPath", "Library path (local mount)")}
            {textField("etvPathPrefix", "ErsatzTV path prefix to rewrite")}
            <Field label="Promo delivery">
              <SelectField
                value={settings.promoDeliveryMode ?? "remote-stream"}
                onValueChange={(value) =>
                  patch("promoDeliveryMode", value as PromoDeliveryMode)
                }
                options={PROMO_DELIVERY_MODES.map((mode) => ({
                  value: mode,
                  label: PROMO_DELIVERY_MODE_LABELS[mode],
                }))}
              />
            </Field>
            {textField(
              "outputPath",
              settings.promoDeliveryMode === "file"
                ? "Output path (this app writes MP4 here)"
                : "Output path (this app writes YAML here)",
              { placeholder: "/data/output" },
            )}
            {textField(
              "etvLibraryPath",
              "ErsatzTV library path (same folder as ETV sees it)",
              { placeholder: "/media/videos/promos" },
            )}
            {settings.promoDeliveryMode !== "file" &&
              textField(
                "etvOnDemandBaseUrl",
                "On-demand base URL (this app, as ETV reaches it)",
                { placeholder: "http://tv-promo-generator:5174" },
              )}
            {textField("regenLeadMinutes", "Regen lead time (minutes)", {
              type: "number",
            })}
            {textField(
              "timeZone",
              "Display timezone (IANA, e.g. America/New_York)",
            )}
            {textField(
              "etvConfigPath",
              "ErsatzTV config path (templates/graphics-elements)",
              { placeholder: "/root/.local/share/ersatztv" },
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {settings.promoDeliveryMode === "file" ? (
              <>
                File mode bakes <code>next-items.mp4</code> under Output path
                and Push registers an Other Videos library at ErsatzTV library
                path. Generate on Channels (or the scheduler) before Push.
              </>
            ) : (
              <>
                Remote Stream mode writes <code>next-items.yml</code> under
                Output path and registers a Remote Streams library. On-demand
                example: <code>http://tv-promo-generator:5174</code> →{" "}
                <code>/live/{"{channel}"}/promo.ts</code>.
              </>
            )}
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Encoding"
          description="Hardware acceleration, codec, and bitrate for generated promos."
        />
        <CardBody>
          <div className="settings-grid">
            <Field label="Hardware acceleration">
              <SelectField
                value={settings.hardwareAcceleration}
                onValueChange={(value) =>
                  patch("hardwareAcceleration", value as HardwareAcceleration)
                }
                options={HW.map((h) => ({ value: h, label: h }))}
              />
            </Field>
            <Field label="Video codec">
              <SelectField
                value={settings.videoCodec}
                onValueChange={(value) =>
                  patch("videoCodec", value as VideoCodec)
                }
                options={CODECS.map((c) => ({ value: c, label: c }))}
              />
            </Field>
            {textField("resolution", "Resolution (e.g. 1920x1080)")}
            {textField("videoBitrate", "Video bitrate (kbps)", {
              type: "number",
            })}
            {textField("audioBitrate", "Audio bitrate (kbps)", {
              type: "number",
            })}
            {textField("videoPreset", "Video preset")}
            {textField("videoProfile", "Video profile")}
            {textField("vaapiDevice", "VAAPI device")}
            <Field label="VAAPI driver">
              <SelectField
                value={settings.vaapiDriver}
                onValueChange={(value) =>
                  patch("vaapiDriver", value as VaapiDriver)
                }
                options={DRIVERS.map((d) => ({ value: d, label: d }))}
              />
            </Field>
            {textField("vaapiDisplay", "VAAPI display")}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Promo video"
          description="Applies to the next-items promo video, not channel overlays."
        />
        <CardBody>
          <div className="settings-grid">
            <Field label="Items in promo">
              <SelectField
                value={String(settings.promoItemCount ?? 3)}
                onValueChange={(value) =>
                  patch("promoItemCount", Number(value) as PromoItemCount)
                }
                options={PROMO_ITEM_COUNTS.map((n) => ({
                  value: String(n),
                  label: `${n} item${n === 1 ? "" : "s"} (${n * 10}s)`,
                }))}
              />
            </Field>
            <Field label="Lower-third width">
              <SelectField
                value={settings.lowerThirdFullWidth ? "full" : "follow"}
                onValueChange={(value) =>
                  patch("lowerThirdFullWidth", value === "full")
                }
                options={[
                  { value: "follow", label: "Follow focused item (slides)" },
                  { value: "full", label: "Full width, fixed left" },
                ]}
              />
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Channel graphics"
          description="Now/Mid/Next overlays via ErsatzTV graphics. Push from Channels to deploy."
        />
        <CardBody>
          <div className="settings-grid">
            <Field label="Overlay image">
              <SelectField
                value={settings.graphicsImageSource ?? "artwork"}
                onValueChange={(value) =>
                  patch("graphicsImageSource", value as GraphicsImageSource)
                }
                options={GRAPHICS_IMAGE_SOURCES.map((src) => ({
                  value: src,
                  label: GRAPHICS_IMAGE_SOURCE_LABELS[src],
                }))}
              />
            </Field>
            {textField(
              "graphicsBarHeightPercent",
              "Overlay bar height (% of frame)",
              { type: "number" },
            )}
            {textField("graphicsFadeSeconds", "Fade in/out (seconds)", {
              type: "number",
            })}
          </div>

          <div className="mt-2 space-y-0">
            <SwitchRow
              label="Now bumper (after start)"
              checked={settings.graphicsNowEnabled ?? true}
              onChange={(checked) => patch("graphicsNowEnabled", checked)}
            />
            <div className="settings-grid ps-1">
              {textField("graphicsNowDelaySeconds", "Now delay (seconds)", {
                type: "number",
              })}
              {textField(
                "graphicsNowDurationSeconds",
                "Now duration (seconds)",
                { type: "number" },
              )}
            </div>

            <SwitchRow
              label="Mid sequence (Now → fade → Next)"
              checked={settings.graphicsMidEnabled ?? true}
              onChange={(checked) => patch("graphicsMidEnabled", checked)}
            />
            <div className="settings-grid ps-1">
              {textField(
                "graphicsMidStartPercent",
                "Mid start (% of content length)",
                { type: "number" },
              )}
              {textField(
                "graphicsMidDurationSeconds",
                "Mid bumper duration each (seconds)",
                { type: "number" },
              )}
            </div>

            <SwitchRow
              label="Next bumper (before end)"
              checked={settings.graphicsNextEnabled ?? true}
              onChange={(checked) => patch("graphicsNextEnabled", checked)}
            />
            <div className="settings-grid ps-1">
              {textField(
                "graphicsNextBeforeEndSeconds",
                "Next before-end (seconds)",
                { type: "number" },
              )}
              {textField(
                "graphicsNextDurationSeconds",
                "Next duration (seconds)",
                { type: "number" },
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Audio"
          description="How original audio mixes with VO."
        />
        <CardBody>
          <div className="settings-grid">
            <Field label="Original item volume">
              <div className="range-row">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={settings.sourceAudioVolume ?? 0}
                  onChange={(e) =>
                    patch("sourceAudioVolume", Number(e.target.value))
                  }
                />
                <span className="range-value">
                  {typeof settings.sourceAudioVolume === "undefined" ||
                  settings.sourceAudioVolume <= 0
                    ? "Skip"
                    : `${settings.sourceAudioVolume}%`}
                </span>
              </div>
            </Field>
            {(settings.sourceAudioVolume ?? 0) > 0 && (
              <Field label="Play original audio after voice-over">
                <SelectField
                  value={settings.sourceAudioAfterVoice ? "true" : "false"}
                  onValueChange={(value) =>
                    patch("sourceAudioAfterVoice", value === "true")
                  }
                  options={[
                    { value: "true", label: "On — mute until VO ends" },
                    { value: "false", label: "Off — mix under VO" },
                  ]}
                />
              </Field>
            )}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Voice"
          description="Voice-over generation and Piper language overrides."
        />
        <CardBody>
          <SwitchRow
            label="Enable voice-over"
            checked={settings.voiceEnabled}
            onChange={(checked) => patch("voiceEnabled", checked)}
          />

          {settings.voiceEnabled ? (
            <>
              <div className="settings-grid">
                <Field label="Auto VO prewarm">
                  <SelectField
                    value={settings.voPrewarmMode ?? "sessions"}
                    onValueChange={(value) =>
                      patch("voPrewarmMode", value as VoPrewarmMode)
                    }
                    options={VO_PREWARM_MODES.map((mode) => ({
                      value: mode,
                      label: VO_PREWARM_MODE_LABELS[mode],
                    }))}
                  />
                </Field>
                <Field label="Voice provider">
                  <SelectField
                    value={settings.voiceProvider}
                    onValueChange={(value) =>
                      patch("voiceProvider", value as VoiceProvider)
                    }
                    options={VOICE_PROVIDERS.map((provider) => ({
                      value: provider,
                      label: VOICE_PROVIDER_LABELS[provider],
                    }))}
                  />
                </Field>
                <Field label="Show voice detail">
                  <SelectField
                    value={settings.showVoiceDetail}
                    onValueChange={(value) =>
                      patch("showVoiceDetail", value as ShowVoiceDetail)
                    }
                    options={SHOW_VOICE_DETAILS.map((mode) => ({
                      value: mode,
                      label: SHOW_VOICE_DETAIL_LABELS[mode],
                    }))}
                  />
                </Field>
                {textField("voicePauseMs", "Cue→title pause (ms)", {
                  type: "number",
                })}
                {textField("ttsTimeoutMs", "TTS timeout (ms)", {
                  type: "number",
                })}
              </div>

              {usesPiper(settings.voiceProvider) ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <h3 className="mb-1 text-sm font-semibold">
                      Piper / Wyoming
                    </h3>
                    <p className="mb-3 text-xs text-muted-foreground">
                      Used when provider is Auto or Piper. Leave language
                      overrides empty to use the defaults above.
                    </p>
                    <div className="settings-grid">
                      {textField("piperUrl", "Piper URL")}
                      {textField("piperVoice", "Default Piper voice")}
                      {textField(
                        "piperSpeaker",
                        "Default Piper speaker (optional)",
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-3 text-sm font-semibold">
                      Language overrides
                    </h3>
                    <div className="settings-grid">
                      {CHANNEL_LANGUAGES.map((lang) => (
                        <div
                          key={lang.code}
                          className="rounded-lg border border-border bg-secondary/60 p-3"
                        >
                          <div className="mb-2 text-xs text-muted-foreground">
                            {lang.label} ({lang.code})
                          </div>
                          <Field label="Voice">
                            <Input
                              value={
                                settings.piperVoiceByLanguage[lang.code] ?? ""
                              }
                              placeholder={settings.piperVoice || "default"}
                              onChange={(e) => {
                                const next = {
                                  ...settings.piperVoiceByLanguage,
                                };

                                const value = e.target.value;
                                if (value.trim()) next[lang.code] = value;
                                else delete next[lang.code];

                                patch("piperVoiceByLanguage", next);
                              }}
                            />
                          </Field>
                          <Field label="Speaker" className="mb-0">
                            <Input
                              value={
                                settings.piperSpeakerByLanguage[lang.code] ?? ""
                              }
                              placeholder={settings.piperSpeaker || "default"}
                              onChange={(e) => {
                                const next = {
                                  ...settings.piperSpeakerByLanguage,
                                };

                                const value = e.target.value;
                                if (value.trim()) next[lang.code] = value;
                                else delete next[lang.code];

                                patch("piperSpeakerByLanguage", next);
                              }}
                            />
                          </Field>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Actions" />
        <CardBody>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              loading={validating}
              disabled={saving || resetting}
              onClick={() => void onValidate()}
            >
              Validate settings
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={resetting}
              disabled={saving || validating}
              title="Rewrite settings.json with built-in defaults"
              onClick={() => void onReset()}
            >
              Reset to defaults
            </Button>
            {message ? (
              <span
                className={
                  validation && !validation.ok
                    ? "text-sm text-destructive"
                    : "text-sm text-success"
                }
              >
                {message}
              </span>
            ) : null}
            {error ? (
              <span className="text-sm text-destructive">{error}</span>
            ) : null}
          </div>

          {validation ? (
            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold">
                Validation {validation.ok ? "passed" : "failed"}
              </h3>
              <ul className="item-list">
                {validation.checks.map((c) => (
                  <li key={c.id} className={c.ok ? "success" : "error"}>
                    <strong>{c.label}</strong>: {c.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </CardBody>
      </Card>

      <FloatingDirtyBar
        dirty={dirty}
        busy={saving}
        error={saveError}
        label="Unsaved changes"
        saveLabel="Save settings"
        discardLabel="Discard"
        onSave={() => void save()}
        onDiscard={discard}
        onClearError={() => setSaveError(null)}
      />
    </div>
  );
}
