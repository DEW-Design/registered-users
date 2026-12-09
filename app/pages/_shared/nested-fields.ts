// The fields that belong to a choice, as a group under it (CONTRACTS 2.19). One class string, so every choice that opens fields of its own indents them the same way.
//
// A guide line hangs from the middle of the checkbox (7px in: the checkbox is 16px wide) and the fields start 16px past the label's text, so the line says what they belong to and they do not
// run into the next choice (the designer, 19 Nov 2026: "make the indent visually pleasing"). Systematic and Analysis/Reporting have used it since then; Other's field was indented another way
// until 30 Nov 2026 ("the way we indent input fields when we select methodology and analysis/reporting we need to apply the indent to the other methodology field as well").
export const NESTED_FIELDS = "mt-1 mb-4 ml-[7px] flex flex-col gap-4 border-l-2 border-secondary pl-10";
