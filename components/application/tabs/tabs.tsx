"use client";

import type { ComponentPropsWithRef, FC, ReactNode } from "react";
import { createContext, isValidElement, useContext } from "react";
import type { TabListProps as AriaTabListProps, TabProps as AriaTabProps, TabRenderProps as AriaTabRenderProps } from "react-aria-components";
import { Tab as AriaTab, TabList as AriaTabList, TabPanel as AriaTabPanel, Tabs as AriaTabs, TabsContext, useSlottedContext } from "react-aria-components";
import { Badge } from "@/components/base/badges/badges";
import { cx } from "@/utils/cx";
import { isReactComponent } from "@/utils/is-react-component";

type Orientation = "horizontal" | "vertical";

// Types for different orientations
type HorizontalTypes = "button-brand" | "button-gray" | "button-border" | "button-minimal" | "underline";
type VerticalTypes = "button-brand" | "button-gray" | "button-border" | "button-minimal" | "line";
type TabTypeColors<T> = T extends "horizontal" ? HorizontalTypes : VerticalTypes;

// Styles for different types of tab
const getTabStyles = ({ isFocusVisible, isSelected, isHovered }: AriaTabRenderProps) => ({
    // `button-brand` is the type used for real IA navigation, not just generic in-page tabs (see
    // dashboard's Home and Projects contextual-sidebar switchers) - flagged directly by
    // the user that its hover state didn't match the primary icon rail sitting right next to it.
    // The other types below still merge hover into the same classes as selected (a hover "preview"
    // of what selecting would look like, a defensible choice for a plain in-page tab list); this
    // one instead keeps hover a distinct, neutral `bg-tertiary`/`text-primary` treatment - the same
    // two tokens the icon rail's own non-active hover uses - so a hovered-but-not-yet-selected tab
    // never reads as already selected.
    "button-brand": cx(
        "outline-focus-ring *:data-icon:text-fg-quaternary",
        isFocusVisible && "outline-2 -outline-offset-2",
        isHovered && !isSelected && "bg-tertiary text-primary *:data-icon:text-primary",
        isSelected && "bg-brand-secondary text-brand-secondary *:data-icon:text-fg-brand-secondary_hover",
    ),
    "button-gray": cx(
        "outline-focus-ring *:data-icon:text-fg-quaternary",
        isHovered && "bg-primary_hover text-secondary *:data-icon:text-fg-quaternary_hover",
        isFocusVisible && "outline-2 -outline-offset-2",
        isSelected && "bg-primary_hover text-secondary *:data-icon:text-fg-quaternary_hover",
    ),
    "button-border": cx(
        "outline-focus-ring *:data-icon:text-fg-quaternary",
        isFocusVisible && "outline-2 -outline-offset-2",
        (isSelected || isHovered) && "bg-primary_alt text-secondary shadow-sm *:data-icon:text-fg-quaternary_hover",
    ),
    "button-minimal": cx(
        "rounded-lg outline-focus-ring *:data-icon:text-fg-quaternary",
        isFocusVisible && "outline-2 -outline-offset-2",
        (isSelected || isHovered) && "bg-primary_alt text-secondary shadow-xs ring-1 ring-primary ring-inset *:data-icon:text-fg-quaternary_hover",
    ),
    underline: cx(
        "rounded-none border-b-2 border-transparent outline-focus-ring [--hit-dy:1px] *:data-icon:text-fg-quaternary",
        isFocusVisible && "outline-2 -outline-offset-2",
        (isSelected || isHovered) && "border-fg-brand-secondary_alt text-brand-secondary *:data-icon:text-fg-brand-secondary_hover",
    ),
    line: cx(
        "rounded-none border-l-2 border-transparent outline-focus-ring *:data-icon:text-fg-quaternary",
        isFocusVisible && "outline-2 -outline-offset-2",
        (isSelected || isHovered) && "border-fg-brand-secondary_alt text-brand-secondary *:data-icon:text-fg-brand-secondary_hover",
    ),
});

const sizes = {
    sm: {
        base: "text-sm font-semibold gap-1 *:data-icon:size-4",
        "button-brand": "py-2 px-2.5",
        "button-gray": "py-2 px-2.5",
        "button-border": "py-2 px-2.5",
        "button-minimal": "py-2 px-2.5",
        underline: "px-0.5 pb-2.5 pt-0",
        line: "pl-2.5 pr-3 py-0.5",
    },
    md: {
        // The label renders at 14px (`text-md` is not a defined class), so the icon is 16px like `sm`'s: a 20px icon beside
        // 14px text read as too big. Same icon size at both tab sizes.
        base: "text-md font-semibold gap-1.5 *:data-icon:size-4",
        "button-brand": "py-2.5 px-2.5",
        "button-gray": "py-2.5 px-2.5",
        "button-border": "py-2.5 px-2.5",
        "button-minimal": "py-2.5 px-2.5",
        underline: "px-0.5 pb-2.5 pt-0",
        line: "pr-3.5 pl-3 py-1",
    },
};

// Styles for different types of horizontal tabs
const getHorizontalStyles = ({ size, fullWidth }: { size?: "sm" | "md"; fullWidth?: boolean }) => ({
    "button-brand": "gap-1",
    "button-gray": "gap-1",
    "button-border": cx("gap-1 rounded-[10px] bg-secondary p-1 ring-1 ring-secondary ring-inset", size === "md" && "rounded-xl p-1.5"),
    "button-minimal": "gap-0.5 rounded-lg bg-secondary ring-1 ring-inset ring-secondary",
    underline: cx(size === "md" ? "gap-4" : "gap-3", fullWidth && "w-full gap-4"),
    line: "gap-2",
});

interface TabListComponentProps<T extends object, K extends Orientation> extends Omit<AriaTabListProps<T>, "items"> {
    /** The size of the tab list. */
    size?: keyof typeof sizes;
    /** The type of the tab list. */
    type?: TabTypeColors<K>;
    /** The orientation of the tab list. */
    orientation?: K;
    /** The items of the tab list. When provided, tabs are rendered automatically via the render function in children. */
    items?: T[];
    /** Whether the tab list is full width. */
    fullWidth?: boolean;
}

const TabListContext = createContext<Omit<TabListComponentProps<TabComponentProps, Orientation>, "items">>({
    size: "sm",
    type: "button-brand",
});

export const TabList = <T extends Orientation>({
    size = "sm",
    type = "button-brand",
    orientation: orientationProp,
    fullWidth,
    className,
    children,
    ...otherProps
}: TabListComponentProps<TabComponentProps, T>) => {
    const context = useSlottedContext(TabsContext);

    const orientation = orientationProp ?? context?.orientation ?? "horizontal";

    return (
        <TabListContext.Provider value={{ size, type, orientation, fullWidth }}>
            <AriaTabList
                {...otherProps}
                className={(state) =>
                    cx(
                        "font-body group flex",

                        getHorizontalStyles({
                            size,
                            fullWidth,
                        })[type as HorizontalTypes],

                        orientation === "vertical" && "w-max flex-col",

                        // Only horizontal tabs with underline type have bottom border
                        orientation === "horizontal" &&
                            type === "underline" &&
                            "relative before:absolute before:inset-x-0 before:bottom-0 before:h-px before:bg-[var(--ui-border-secondary)]",

                        typeof className === "function" ? className(state) : className,
                    )
                }
            >
                {children ?? (otherProps.items ? (item) => <Tab {...item}>{item.children}</Tab> : undefined)}
            </AriaTabList>
        </TabListContext.Provider>
    );
};

export const TabPanel = (props: ComponentPropsWithRef<typeof AriaTabPanel>) => {
    return (
        <AriaTabPanel
            {...props}
            className={(state) =>
                cx(
                    "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
                    typeof props.className === "function" ? props.className(state) : props.className,
                )
            }
        />
    );
};

interface TabComponentProps extends AriaTabProps {
    /** The label of the tab. */
    label?: ReactNode;
    /** The children of the tab. */
    children?: ReactNode | ((props: AriaTabRenderProps) => ReactNode);
    /** Icon component or element to show before the text */
    icon?: FC<{ className?: string }> | ReactNode;
    /** The badge displayed next to the label. */
    badge?: number | string;
    /** Draw the icon alone: the label is the tab's accessible name and its native tooltip, not text. For a short toggle of two or three views that has no room for words (opt-in). */
    iconOnly?: boolean;
}

export const Tab = ({ label, children, badge, icon: Icon, iconOnly = false, className, ...otherProps }: TabComponentProps) => {
    const { size = "sm", type = "button-brand", fullWidth } = useContext(TabListContext);

    const showPillColorBadge = type === "underline" || type === "line" || type === "button-brand";

    return (
        <AriaTab
            {...otherProps}
            {...(iconOnly && typeof label === "string" ? { "aria-label": label } : {})}
            className={(prop) =>
                cx(
                    "font-body hit-area relative z-10 flex h-max cursor-pointer items-center justify-center gap-2 rounded-md whitespace-nowrap text-quaternary transition duration-100 ease-linear",
                    // Tabs stacked in column 2 are close together: their hit area is as drawn (`hit-area`, globals.css).
                    "group-data-[orientation=vertical]:justify-start group-data-[orientation=vertical]:after:content-none",
                    fullWidth && "w-full flex-1",
                    sizes[size].base,
                    sizes[size][type],
                    // Icon alone: the padding is the icon box's own (it carries the tooltip), so the tab is as big as its box and no bigger.
                    iconOnly && "p-0!",
                    getTabStyles(prop)[type],
                    typeof className === "function" ? className(prop) : className,
                )
            }
        >
            {(state) => (
                <>
                    {/* Icon */}
                    {isValidElement(Icon) && Icon}
                    {isReactComponent(Icon) && !iconOnly && <Icon data-icon className="transition-inherit-all" />}
                    {/* Icon alone: the label is its native tooltip, on its own padding (the tab's), so the whole tab shows it. */}
                    {isReactComponent(Icon) && iconOnly && (
                        <span title={typeof label === "string" ? label : undefined} className="flex px-2.5 py-2">
                            {/* A grandchild of the tab, so the tab's own `*:data-icon` size and colour rules do not reach it: the size is set here and the colour is the tab's text colour. */}
                            <Icon className="size-4 transition-inherit-all" />
                        </span>
                    )}

                    <span className={cx("flex items-center gap-1.5", type !== "line" && "px-0.5", iconOnly && "sr-only")}>
                        {typeof children === "function" ? children(state) : children || label}

                        {/* Badge - `badge != null && badge !== ""`, not `badge &&`: a real, valid
                            `badge={0}` (an empty status bucket shown as a tab) is falsy, so `&&`
                            rendered the bare text "0" next to the label instead of a zero-count
                            pill. Caught live via /proto/collection-sidebar's own "Revoked 0" tab. */}
                        {badge != null && badge !== "" && (
                            <Badge
                                size="sm"
                                type={showPillColorBadge ? "pill-color" : "modern"}
                                color={showPillColorBadge && (state.isHovered || state.isSelected) ? "brand" : "gray"}
                                // Badge's own `sm` padding (py-1.5/px-2) is tuned for text labels like
                                // "Active" - fine when they're naturally wider than tall regardless. A
                                // short count badge needs less vertical padding to avoid rendering as a
                                // tall oval instead of a near-circle; min-w-5 keeps it round rather than
                                // squeezed for a single digit while still growing for 2+ digits.
                                className={cx(
                                    "hidden min-w-5 justify-center py-1 tabular-nums transition-inherit-all md:flex",
                                    size === "sm" && "-my-px",
                                )}
                            >
                                {badge}
                            </Badge>
                        )}
                    </span>
                </>
            )}
        </AriaTab>
    );
};

export const Tabs = ({ className, ...props }: ComponentPropsWithRef<typeof AriaTabs>) => {
    return (
        <AriaTabs
            keyboardActivation="manual"
            {...props}
            className={(state) => cx("flex w-full flex-col", typeof className === "function" ? className(state) : className)}
        />
    );
};

Tabs.Panel = TabPanel;
Tabs.List = TabList;
Tabs.Item = Tab;
