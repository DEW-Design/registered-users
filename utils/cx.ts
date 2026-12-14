import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
    extend: {
        theme: {
            // `body` is the body text size (CONTRACTS 2.2, globals.css `--text-body`): without it here a size is read as a colour and `text-body text-primary` loses its size.
            text: ["display-xs", "display-sm", "display-md", "display-lg", "display-xl", "display-2xl", "body"],
        },
    },
});

/**
 * This function is a wrapper around the twMerge function.
 * It is used to merge the classes inside style objects.
 */
export const cx = twMerge;

/**
 * This function does nothing besides helping us to be able to
 * sort the classes inside style objects which is not supported
 * by the Tailwind IntelliSense by default.
 */
export function sortCx<T extends Record<string, string | number | Record<string, string | number | Record<string, string | number>>>>(classes: T): T {
    return classes;
}
