import { MouseHelperOptions, MouseState } from "../types";

type PointerCallback = (evt: PointerEvent, state: MouseState) => void;

export default class MouseHelper {
    public state: MouseState = { x: 0, y: 0, isDown: false, elem: null, velocityX: 0, velocityY: 0 };

    private target: HTMLElement | Window;
    private throttle: boolean;
    private decayFactor: number;
    private lastEvt: PointerEvent | null = null;
    private lastTime: number = 0;
    private rafId: number | null = null;
    private decayRaf: number | null = null;

    private downCbs: PointerCallback[] = [];
    private upCbs: PointerCallback[] = [];
    private enterCbs: PointerCallback[] = [];
    private exitCbs: PointerCallback[] = [];
    private moveCbs: PointerCallback[] = [];

    constructor({ target = window, throttle = true, velocityDecay = 0.95 }: MouseHelperOptions = {}) {
        this.target = target;
        this.throttle = throttle;
        this.decayFactor = velocityDecay;
        this.lastTime = performance.now();

        this._onMove = this._onMove.bind(this);
        this._doMove = this._doMove.bind(this);
        this._decay = this._decay.bind(this);
        this._onDown = this._onDown.bind(this);
        this._onUp = this._onUp.bind(this);
        this._onEnter = this._onEnter.bind(this);
        this._onExit = this._onExit.bind(this);

        this.target.addEventListener('pointermove', this._onMove, { passive: true });
    }

    onDown(cb: PointerCallback): () => void {
        if (!this.downCbs.length) this.target.addEventListener('pointerdown', this._onDown, { passive: true });
        this.downCbs.push(cb);
        return () => this._remove(this.downCbs, cb, 'pointerdown', this._onDown as EventListener);
    }

    onUp(cb: PointerCallback): () => void {
        if (!this.upCbs.length) this.target.addEventListener('pointerup', this._onUp, { passive: true });
        this.upCbs.push(cb);
        return () => this._remove(this.upCbs, cb, 'pointerup', this._onUp as EventListener);
    }

    onEnter(cb: PointerCallback): () => void {
        if (!this.enterCbs.length && this.target instanceof HTMLElement) this.target.addEventListener('pointerenter', this._onEnter, { passive: true });
        this.enterCbs.push(cb);
        return () => this._remove(this.enterCbs, cb, 'pointerenter', this._onEnter as EventListener);
    }

    onLeave(cb: PointerCallback): () => void {
        if (!this.exitCbs.length && this.target instanceof HTMLElement) this.target.addEventListener('pointerleave', this._onExit, { passive: true });
        this.exitCbs.push(cb);
        return () => this._remove(this.exitCbs, cb, 'pointerleave', this._onExit as EventListener);
    }

    onMove(cb: PointerCallback): () => void {
        this.moveCbs.push(cb);
        return () => this._remove(this.moveCbs, cb);
    }

    public update(dt?: number): void {
        // dt provided for API consistency; mouse logic uses event-driven timing
        if (this.lastEvt && !this.rafId) {
            this._doMove(this.lastEvt);
            this.lastEvt = null;
        }
    }

    public destroy(): void {
        this.target.removeEventListener('pointermove', this._onMove as EventListener);
        this.target.removeEventListener('pointerdown', this._onDown as EventListener);
        this.target.removeEventListener('pointerup', this._onUp as EventListener);
        if (this.target instanceof HTMLElement) {
            this.target.removeEventListener('pointerenter', this._onEnter as EventListener);
            this.target.removeEventListener('pointerleave', this._onExit as EventListener);
        }
        if (this.rafId != null) cancelAnimationFrame(this.rafId);
        if (this.decayRaf != null) cancelAnimationFrame(this.decayRaf);
    }

    // EventListener signature, cast to PointerEvent internally
    private _onDown(evt: Event): void {
        const pe = evt as PointerEvent;
        this.state.isDown = true;
        this._update(pe);
        this.downCbs.forEach(cb => cb(pe, this.state));
    }

    private _onUp(evt: Event): void {
        const pe = evt as PointerEvent;
        this.state.isDown = false;
        this._update(pe);
        this.upCbs.forEach(cb => cb(pe, this.state));
    }

    private _onEnter(evt: Event): void {
        const pe = evt as PointerEvent;
        this._update(pe);
        this.enterCbs.forEach(cb => cb(pe, this.state));
    }

    private _onExit(evt: Event): void {
        const pe = evt as PointerEvent;
        this._update(pe);
        this.exitCbs.forEach(cb => cb(pe, this.state));
    }

    private _onMove(evt: Event): void {
        const pe = evt as PointerEvent;
        if (this.decayRaf != null) cancelAnimationFrame(this.decayRaf);

        if (this.throttle) {
            this.lastEvt = pe;
            if (this.rafId == null) {
                this.rafId = requestAnimationFrame(() => {
                    if (this.lastEvt) this._doMove(this.lastEvt);
                    this.lastEvt = null;
                    this.rafId = null;
                });
            }
        } else {
            this._doMove(pe);
        }
    }

    private _doMove(evt: PointerEvent): void {
        this.state.elem = evt.target as HTMLElement;
        this._update(evt);
        this.moveCbs.forEach(cb => cb(evt, this.state));
        this.decayRaf = requestAnimationFrame(this._decay);
    }

    private _decay(): void {
        const { velocityX, velocityY } = this.state;
        if (Math.abs(velocityX) > 0.001 || Math.abs(velocityY) > 0.001) {
            this.state.velocityX = velocityX * this.decayFactor;
            this.state.velocityY = velocityY * this.decayFactor;
            this.decayRaf = requestAnimationFrame(this._decay);
        } else {
            this.state.velocityX = 0;
            this.state.velocityY = 0;
            this.decayRaf = null;
        }
    }

    private _update(evt: PointerEvent): void {
        const now = performance.now();
        const dt = now - this.lastTime || 16;
        const dx = evt.clientX - this.state.x;
        const dy = evt.clientY - this.state.y;
        this.state.x = evt.clientX;
        this.state.y = evt.clientY;
        this.state.velocityX = dx / dt;
        this.state.velocityY = dy / dt;
        this.lastTime = now;
    }

    private _remove(
        arr: PointerCallback[],
        cb: PointerCallback,
        type?: string,
        handler?: EventListener
    ): void {
        const idx = arr.indexOf(cb);
        if (idx >= 0) arr.splice(idx, 1);
        if (type && handler && !arr.length) this.target.removeEventListener(type, handler);
    }
}
