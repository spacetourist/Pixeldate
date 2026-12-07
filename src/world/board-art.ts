/** Board-games floor piece. The designer's PNGs live in art/lounge/board-games/.
    Top-left of the 64×48 table is art px (390, 200), on the rug east of Four Up.
    Chairs and the plaque are separate layers so a sitter can sort between them. */
export const BOARD_FLOOR = { x: 390, y: 200 }
export const BOARD_CHAIR_N = { dx: 22, dy: 1 }
export const BOARD_CHAIR_S = { dx: 23, dy: 32 }
export const BOARD_PLAQUE = { dx: 8, dy: 53 }
/** Centre of each chair's seat, in room art px. North faces the board (down the screen); south faces it (up). */
export const BOARD_SEAT_N = { x: 422, y: 209 }
export const BOARD_SEAT_S = { x: 422, y: 244 }
/** Drop the north sitter so the hips meet the table's far rim, instead of hovering behind it. */
export const BOARD_NORTH_DROP = 12
/** Art-y of that far rim (the first full-width row of the tabletop). The north sitter is clipped below it. */
export const BOARD_TOP_Y = BOARD_FLOOR.y + 10
/** Sort keys from the table's top, then a layer, matching the people zIndex (y * 1024 + layer). */
export const boardZ = (dy: number, layer: number) => (BOARD_FLOOR.y + dy) * 1024 + layer
