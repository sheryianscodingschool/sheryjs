import { DebugHelper } from '../../../helpers/DebugHelper';
import { copyToClipboard } from '../../../Utils';


export function debugUI(globalConfig: any, debugConfig: any) {
    let debug: DebugHelper | null = null;

    debug = new DebugHelper({ title: 'ImageEffect Debug', width: 360 });

    if (!debug) return null

    const btn = debug.addButton({ title: 'Save To Clipboard' });
    const setBtnState = (button: HTMLButtonElement, ms = 400) => {
        const prev = button.textContent || '';
        button.textContent = 'Copied!';
        setTimeout(() => { button.textContent = prev; }, ms);
    };

    btn.on('click', (e: any) => {
        const button = e && e.native && e.native.target ? e.native.target as HTMLButtonElement : null;
        const json = JSON.stringify(debugConfig, null, 2);
        copyToClipboard(json).then(
            () => button && setBtnState(button, 1000),
            () => button && setBtnState(button, 800)
        );
    });


    const tabs = debug.addTab(
        {
            pages:
                [
                    { title: 'Controls' },
                    { title: 'Shape' },
                    { title: 'Gooey' }
                ]
        });

    return tabs;
}

export default debugUI;
