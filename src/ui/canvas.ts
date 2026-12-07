import { Canvas as TgfxCanvas } from 'nitro-ui-tgfx'
import { createUnistylesComponent } from 'unistyles'

/** tgfx's `Canvas` taking Unistyles styles. Its ref is the tgfx view, so styles reach it by rendering. */
export const Canvas = createUnistylesComponent(TgfxCanvas, 'Other', { ref: false })
