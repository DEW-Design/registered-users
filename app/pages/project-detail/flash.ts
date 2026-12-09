// The "here it is" highlight: scroll a field into the middle of its scroll area and flash it once in
// the brand tint. One helper, so every jump to a field (an artefact's "Go to record", a note in the
// notes list, an edit started from the details panel) looks the same. A Web Animation on a panel that removes
// itself when it ends.
export function flashElement(
  el: HTMLElement | null | undefined,
  { scroll = true, hold = 0 }: { scroll?: boolean; hold?: number } = {},
) {
  if (!el) return;
  if (scroll) el.scrollIntoView({ block: "center", behavior: "smooth" });
  // The highlight is a rounded panel behind the element's content, not the element's own background (the designer, 1 Dec 2026: "this highlight on edit looks so weird", and, when it was only the colour that was changed, "it's not
  // about the soft teal - it just looks so visibly weird"). The element's background was a flat rectangle with square corners the width of the row, taking in the attachments and the comments under a field, among rounded inputs and
  // rounded cards, and crossing the lines between rows. The panel takes the element's own corner radius where it has one (a card), and the radius of a field (8px) where it has not (a row); it is behind the content, so the inputs stay white.
  const style = getComputedStyle(el);
  const radius = parseFloat(style.borderTopLeftRadius) > 0 ? style.borderTopLeftRadius : "8px";
  const wasStatic = style.position === "static";
  const before = { position: el.style.position, isolation: el.style.isolation };
  if (wasStatic) el.style.position = "relative";
  el.style.isolation = "isolate";
  const panel = document.createElement("div");
  panel.setAttribute("aria-hidden", "true");
  Object.assign(panel.style, { position: "absolute", inset: "0", zIndex: "-1", pointerEvents: "none", borderRadius: radius, backgroundColor: "var(--color-brand-50)" });
  el.appendChild(panel);
  // `hold`: ms the tint stays before it fades, for a highlight that has to be read (what a Save changed), not only seen.
  const duration = 2200 + hold;
  const done = () => {
    panel.remove();
    el.style.position = before.position;
    el.style.isolation = before.isolation;
  };
  const animation = panel.animate([{ opacity: 1 }, { opacity: 1, offset: (1320 + hold) / duration }, { opacity: 0 }], { duration, easing: "ease-out" });
  animation.onfinish = done;
  animation.oncancel = done;
}

/** After a Save: the card that was saved, once its view is back, scrolled to and held in the tint long enough to read. */
export function flashSavedCard(cardId: string) {
  setTimeout(() => flashElement(document.getElementById(cardId), { hold: 3000 }), 400);
}
