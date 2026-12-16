import { Pane } from "tweakpane";
import * as EssentialsPlugin from "@tweakpane/plugin-essentials";

export interface FpsGraph {
    begin(): void;
    end(): void;
    dispose(): void;
}

/** Small draggable FPS graph in the bottom-left corner. */
export function createFpsGraph(): FpsGraph {
    const pane = new Pane({ title: "FPS" });
    pane.registerPlugin(EssentialsPlugin);
    const el = pane.element.parentElement as HTMLElement | null;
    if (el) Object.assign(el.style, { position: "fixed", left: "20px", right: "auto", top: "auto", bottom: "20px", width: "220px", zIndex: "999999" });
    const blade = pane.addBlade({ view: "fpsgraph", label: "FPS", rows: 2 }) as unknown as { begin(): void; end(): void };
    return {
        begin: () => blade.begin(),
        end: () => blade.end(),
        dispose: () => pane.dispose(),
    };
}
