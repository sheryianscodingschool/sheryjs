// Shared by the base vertex and fragment shaders, available to every effect.

// 0 = always on, 1 = on while hovered, 2 = off while hovered
uniform int uEffectHover;

// How strongly the current effect should apply right now (0..1)
float effectAmount() {
    if (uEffectHover == 1) return uIntercept;
    if (uEffectHover == 2) return 1.0 - uIntercept;
    return 1.0;
}
