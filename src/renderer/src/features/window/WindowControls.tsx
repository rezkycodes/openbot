import type { WindowControlAction, WindowControlState } from "@openbot/contracts/ipc";
import type { AppTextKey } from "@openbot/i18n";
import { Button } from "@openbot/ui";
import { useText } from "@openbot/ui/text";
import { createSignal, For, onSettled, Show } from "solid-js";
import { appPort } from "../../app-port";
import { usePlatform } from "../../platform";

const INTEGRATED_CONTROLS_ATTRIBUTE = "data-integrated-window-controls";

const WINDOWED_STATE: WindowControlState = { maximized: false, fullScreen: false };

const CONTROL_ORDER = ["close", "minimize", "toggle-maximize"] as const satisfies readonly WindowControlAction[];

const CONTROL_LABEL = {
  close: "common.close",
  minimize: "window.minimize",
  "toggle-maximize": "window.maximize",
} as const satisfies Record<WindowControlAction, AppTextKey>;

const GLYPH_PATH = {
  close: "M3.6 3.6 8.4 8.4M8.4 3.6 3.6 8.4",
  minimize: "M3 6h6",
  maximize: "M3.4 8.6V5.1L6.9 8.6ZM8.6 3.4V6.9L5.1 3.4Z",
  restore: "M2.8 6.9H5.1V9.2ZM9.2 5.1H6.9V2.8Z",
} as const;

function glyphPath(action: WindowControlAction, maximized: boolean): string {
  if (action !== "toggle-maximize") return GLYPH_PATH[action];
  return maximized ? GLYPH_PATH.restore : GLYPH_PATH.maximize;
}

function IntegratedWindowControls() {
  const { t } = useText();
  const platform = usePlatform();
  const [state, setState] = createSignal(WINDOWED_STATE);

  onSettled(() => {
    document.documentElement.setAttribute(INTEGRATED_CONTROLS_ATTRIBUTE, "");
    const unsubscribe = appPort().onWindowControlState(setState);
    void appPort()
      .getWindowControlState()
      .then(setState)
      .catch(() => undefined);
    return () => {
      unsubscribe();
      document.documentElement.removeAttribute(INTEGRATED_CONTROLS_ATTRIBUTE);
    };
  });

  const label = (action: WindowControlAction) =>
    action === "toggle-maximize" && state().maximized ? t("window.restore") : t(CONTROL_LABEL[action]);

  return (
    <Show when={!state().fullScreen}>
      <div class="window-controls" data-window-inactive={platform.appFocused() ? undefined : ""}>
        <For each={CONTROL_ORDER}>
          {(action) => (
            <Button
              type="button"
              variant="ghost"
              class="window-control"
              data-window-control={action}
              aria-label={label(action)}
              onClick={() => {
                void appPort()
                  .controlWindow(action)
                  .catch(() => undefined);
              }}
            >
              <svg class="window-control-glyph" viewBox="0 0 12 12" aria-hidden="true">
                <path d={glyphPath(action, state().maximized)} />
              </svg>
            </Button>
          )}
        </For>
      </div>
    </Show>
  );
}

export function WindowControls() {
  const platform = usePlatform();
  return (
    <Show when={platform.appInfo()?.integratedWindowControls === true}>
      <IntegratedWindowControls />
    </Show>
  );
}
