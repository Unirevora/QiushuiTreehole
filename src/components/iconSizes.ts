/**
 * Icon sizes. Icons take their size from this scale instead of an inline number, so the
 * set of sizes in use stays in one reviewable place and a change lands everywhere at once.
 */
export const ICON_SIZE = {
    /** Glyphs that sit inside running text, such as an external-link arrow. */
    inline: 12,
    /** Carets and badges that ride on small labels. */
    caret: 13,
    /** Compact controls inside menus, popovers and inline rows. */
    compact: 14,
    /** Menu check marks and side-rail affordances. */
    menu: 15,
    /** Action bars, composer tools and preference rows. */
    action: 16,
    /** Rail headings and transient status glyphs. */
    heading: 17,
    /** Top bar actions, notices and banners. */
    chrome: 18,
    /** Primary navigation and window chrome. */
    navigation: 19,
    /** Mobile navigation. */
    mobile: 20,
    /** Image lightbox zoom controls. */
    zoom: 21,
    /** Empty and error state glyphs. */
    state: 22,
    /** The single large illustration glyph. */
    illustration: 26,
} as const;
