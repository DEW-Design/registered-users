"use client";

// Shared 4-method geographic extent chooser - Step 2's own "Geographic Extent" and every location
// restriction entry in Step 3 both need "upload a shapefile / draw on the map / pick from a list of
// named places / enter coordinates", so it's built once here rather than twice. Reuses the real map
// (app/pages/_shared/map-search/sa-map.tsx) already built for the Explore map-search screen, instead
// of a second, disconnected geography. The list is the Named location vocabulary (location-list.ts).

import { useState } from "react";
import dynamic from "next/dynamic";
import { Dialog, Modal, ModalOverlay } from "react-aria-components";
import { Upload01, Map01, List as ListIcon, Target04, Maximize02, Minimize02 } from "@untitledui/icons";
import { Tabs, TabList, Tab, TabPanel } from "@/components/application/tabs/tabs";
import { InputFile } from "@/components/base/input/input-file";
import { InputNumber } from "@/components/base/input/input-number";
import { Select } from "@/components/base/select/select";
import { CoordinateFields } from "@/app/pages/_shared/coordinate-fields";
import { SA_NATIONAL_PARKS, boundarySummary, type Boundary, type DrawTool } from "@/app/pages/_shared/map-search/geo";
import { DrawStatusLine, DrawToolButtons } from "@/app/pages/_shared/map-search/draw-tool-buttons";
import { parseShapefileUpload } from "@/app/pages/_shared/map-search/shapefile";
import { ExpandableMap } from "@/app/pages/_shared/map-search/expandable-map";
import { findListedLocation, useLocationList } from "@/app/pages/_shared/map-search/location-list";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import type { GeoExtentValue, GeoMethod } from "./types";

/** A short, human-readable summary of a geographic extent - shared by Step 2's own review screen
 *  and every location restriction entry in Step 3, so the two can't describe the same shape of
 *  data two different ways. */
export function geoExtentSummary(extent: GeoExtentValue): string {
    if (extent.method === "list" && extent.parkId) {
        const park = SA_NATIONAL_PARKS.find((p) => p.id === extent.parkId);
        return extent.listName ?? park?.name ?? "Selected location";
    }
    if (extent.method === "shapefile") return extent.shapefileName ?? "Uploaded shapefile";
    if (extent.boundary) return boundarySummary(extent.boundary);
    return "Not yet defined";
}

const SAMap = dynamic(() => import("@/app/pages/_shared/map-search/sa-map"), {
    ssr: false,
    loading: () => (
        <div className="flex size-full items-center justify-center bg-secondary">
            <p className="text-sm text-tertiary">Loading map…</p>
        </div>
    ),
});

const METHOD_TABS: { id: GeoMethod; label: string; icon: typeof Upload01 }[] = [
    { id: "map", label: "Draw on the Map", icon: Map01 },
    { id: "list", label: "Choose from a List", icon: ListIcon },
    { id: "coordinates", label: "Coordinates", icon: Target04 },
    { id: "shapefile", label: "Upload Shapefile", icon: Upload01 },
];

const SHORT_LABELS: Record<GeoMethod, string> = { shapefile: "Shapefile", map: "Draw", list: "List", coordinates: "Coordinates" };


/** A real full-screen view of the same map, opened via the expand icon on the compact map - per
 *  direct feedback that the inline map ("a very small window") makes drawing an accurate boundary
 *  hard. Built directly on react-aria's `ModalOverlay`/`Modal`/`Dialog` (the same real primitives
 *  `app/pages/_shared/map-search/side-panel.tsx` uses for its own slide-over) rather than the
 *  centred `components/application/modals/modal.tsx` pair, which hardcodes a constrained width -
 *  wrong for a map that should fill the viewport. Shares the exact same `boundary`/`onBoundaryAdd`/
 *  `activeDrawTool` state as the compact map (lifted to `GeoExtentPicker`), so a shape drawn here is
 *  the same real boundary the compact view and the rest of the wizard already read from - never a
 *  second, disconnected map. Draw circle/polygon stay available here too, per direct request. */
function MapFullscreenOverlay({
    isOpen,
    onOpenChange,
    boundary,
    onBoundaryAdd,
    activeDrawTool,
    onDrawToolChange,
    outlines = [],
}: {
    outlines?: Boundary[];
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    boundary: Boundary | null | undefined;
    onBoundaryAdd: (boundary: Boundary) => void;
    activeDrawTool: DrawTool | null;
    onDrawToolChange: (tool: DrawTool | null) => void;
}) {
    return (
        <ModalOverlay
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            isDismissable
            className={({ isEntering, isExiting }) =>
                cx(
                    // z-[9999], not the usual z-50 - the compact map still mounted behind this
                    // overlay is a real Leaflet instance whose own internal panes (tile/overlay/
                    // marker/popup) use z-index values up to ~700, comfortably above a plain z-50
                    // and bleeding straight through it (confirmed live: the small map rendered on
                    // top of the "full screen" one). This overlay needs to sit above every Leaflet
                    // pane on the page, not just above ordinary page content.
                    "fixed inset-0 z-[9999] bg-overlay",
                    isEntering && "duration-300 ease-out animate-in fade-in",
                    isExiting && "duration-200 ease-in animate-out fade-out",
                )
            }
        >
            <Modal className="fixed inset-0 z-[9999] flex flex-col bg-primary outline-hidden">
                {/* font-barlow - ModalOverlay/Modal portal straight to <body>, outside any
                    font-scoping wrapper around the trigger, same reason side-panel.tsx's own
                    Dialog carries it explicitly. */}
                <Dialog className="font-barlow flex h-full flex-col outline-hidden">
                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-secondary p-4">
                        <DrawToolButtons activeDrawTool={activeDrawTool} onDrawToolChange={onDrawToolChange} />
                        <Button color="secondary" size="sm" iconLeading={Minimize02} onClick={() => onOpenChange(false)}>
                            Exit full screen
                        </Button>
                    </div>
                    <div className="min-h-0 flex-1">
                        <SAMap
                            boundaries={boundary ? [boundary] : []}
                            outlines={outlines}
                            onBoundaryAdd={onBoundaryAdd}
                            activeDrawTool={activeDrawTool}
                            onDrawToolChange={onDrawToolChange}
                            pointLabels
                            className="size-full"
                        />
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}

export function GeoExtentPicker({
    value,
    onChange,
    defaultRadiusKm = 25,
    referenceBoundaries = [],
    compactTabs = false,
    expand = "fullscreen",
    hideRadius = false,
}: {
    value: GeoExtentValue;
    onChange: (value: GeoExtentValue) => void;
    /** Radius of a point entered by coordinates. Registration uses 25 km; a survey record uses a small one. */
    defaultRadiusKm?: number;
    /** Areas shown on the map for reference (for example, the area a record must sit inside). */
    referenceBoundaries?: Boundary[];
    /** Short tab names (Shapefile, Draw, List, Coordinates), for a narrow column. */
    compactTabs?: boolean;
    /** How the drawing map opens larger. "modal" is the shared Expand button and dialog every other map in the app uses
     *  (`ExpandableMap`), with the draw tools in its title bar; Add Project option 2's version 2 uses it (the designer,
     *  9 Oct 2026). "fullscreen", the default, keeps this picker's own full screen view for every other caller. */
    expand?: "fullscreen" | "modal";
    /** Leave out the Radius field of the Coordinates tab: a point is then taken at `defaultRadiusKm` (the designer, 1 Dec 2026, for a survey record's location: "remove this for now"). Default `false`, so Add Project keeps it. */
    hideRadius?: boolean;
}) {
    const [activeDrawTool, setActiveDrawTool] = useState<DrawTool | null>(null);
    const [coordRadius, setCoordRadius] = useState(defaultRadiusKm);
    const [shapefileError, setShapefileError] = useState<string | null>(null);
    const [isMapExpanded, setIsMapExpanded] = useState(false);
    const locations = useLocationList();

    return (
        <div className="flex w-full flex-col gap-4">
            <Tabs selectedKey={value.method ?? "map"} onSelectionChange={(key) => onChange({ ...value, method: key as GeoMethod })} className="flex flex-col gap-3">
                <TabList aria-label="Geographic extent method" type="button-border" size="sm" fullWidth>
                    {METHOD_TABS.map((m) => (
                        <Tab key={m.id} id={m.id} label={compactTabs ? SHORT_LABELS[m.id] : m.label} icon={m.icon} />
                    ))}
                </TabList>

                <TabPanel id="shapefile" className="flex flex-col gap-3 pt-2">
                    <InputFile
                        label="Upload a shapefile"
                        placeholder="Choose a file"
                        acceptedFileTypes={[".geojson", ".shp"]}
                        onChange={(files) => {
                            const list = files ? Array.from(files) : [];
                            if (list.length === 0) return;
                            setShapefileError(null);
                            // Read the file for real, so the shape can be drawn and checked; the first
                            // polygon (or a small circle round the first point) becomes the extent.
                            parseShapefileUpload(list)
                                .then((layer) => {
                                    const boundary: Boundary | null = layer.polygons[0]
                                        ? { id: `shp-${layer.id}`, kind: "polygon", points: layer.polygons[0], label: layer.name }
                                        : layer.points[0]
                                          ? { id: `shp-${layer.id}`, kind: "circle", center: layer.points[0], radiusKm: coordRadius, label: layer.name }
                                          : null;
                                    onChange({ ...value, method: "shapefile", shapefileName: layer.name, boundary });
                                })
                                .catch((error: unknown) => setShapefileError(error instanceof Error ? error.message : "We couldn't read that file."));
                        }}
                        isInvalid={!!shapefileError}
                        hint={shapefileError ?? "File formats: .geojson or a .shp file. Please ensure your shapefile is in WGS84 EPSG:4326 (latitude, longitude) projection. The area must be less than 25,000km²."}
                    />
                </TabPanel>

                <TabPanel id="map" className="flex flex-col gap-3 pt-2">
                    <DrawStatusLine boundary={value.method === "map" ? value.boundary : null} activeDrawTool={activeDrawTool} onRemove={() => onChange({ ...value, method: "map", boundary: null })} />
                    <DrawToolButtons activeDrawTool={activeDrawTool} onDrawToolChange={setActiveDrawTool} />
                    {expand === "modal" ? (
                        <ExpandableMap
                            title="Draw the project's geographic extent"
                            toolbar={<DrawToolButtons activeDrawTool={activeDrawTool} onDrawToolChange={setActiveDrawTool} />}
                            boundaries={value.boundary ? [value.boundary] : []}
                            outlines={referenceBoundaries}
                            onBoundaryAdd={(boundary) => {
                                onChange({ ...value, method: "map", boundary });
                                setActiveDrawTool(null);
                            }}
                            activeDrawTool={activeDrawTool}
                            onDrawToolChange={setActiveDrawTool}
                            pointLabels
                            className="aspect-[5/4] w-full"
                        />
                    ) : (
                        <>
                            <div className="relative isolate aspect-[5/4] w-full overflow-hidden rounded-lg border border-secondary">
                                <SAMap
                                    boundaries={value.boundary ? [value.boundary] : []}
                                    outlines={referenceBoundaries}
                                    onBoundaryAdd={(boundary) => {
                                        onChange({ ...value, method: "map", boundary });
                                        setActiveDrawTool(null);
                                    }}
                                    activeDrawTool={activeDrawTool}
                                    onDrawToolChange={setActiveDrawTool}
                                    pointLabels
                                    className="size-full"
                                />
                                {/* Positioned top-left, clear of the map's own top-right zoom controls
                                    (app/pages/_shared/map-search/sa-map.tsx's `ZoomControls`, z-[1000]) -
                                    a real, working expand affordance per direct feedback that this inline
                                    view is "a very small window" to draw an accurate boundary in. */}
                                <Button
                                    color="secondary"
                                    size="sm"
                                    iconLeading={Maximize02}
                                    className="absolute top-3 left-3 z-[1001] shadow-md"
                                    onClick={() => setIsMapExpanded(true)}
                                >
                                    Full screen
                                </Button>
                            </div>
                            <MapFullscreenOverlay
                                isOpen={isMapExpanded}
                                onOpenChange={setIsMapExpanded}
                                boundary={value.boundary}
                                outlines={referenceBoundaries}
                                onBoundaryAdd={(boundary) => {
                                    onChange({ ...value, method: "map", boundary });
                                    setActiveDrawTool(null);
                                }}
                                activeDrawTool={activeDrawTool}
                                onDrawToolChange={setActiveDrawTool}
                            />
                        </>
                    )}
                </TabPanel>

                <TabPanel id="list" className="flex flex-col gap-3 pt-2">
                    <Select
                        label="Select a location"
                        placeholder="Search and select from the list"
                        items={locations.map((l) => ({ id: l.id, label: l.name }))}
                        selectedKey={findListedLocation(locations, value.parkId)?.id ?? null}
                        onSelectionChange={(key) => {
                            const place = locations.find((l) => l.id === key);
                            if (!place) return;
                            onChange({
                                ...value,
                                parkId: place.id,
                                listName: place.name,
                                boundary: place.center ? { id: `list-${place.id}`, kind: "circle", center: place.center, radiusKm: 15, label: place.name } : null,
                            });
                        }}
                        className="w-full"
                    >
                        {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
                    </Select>
                </TabPanel>

                <TabPanel id="coordinates" className="flex flex-col gap-3 pt-2">
                    <CoordinateFields
                        lat={value.boundary?.kind === "circle" ? value.boundary.center[0] : null}
                        lon={value.boundary?.kind === "circle" ? value.boundary.center[1] : null}
                        onChange={(lat, lon) =>
                            onChange({
                                ...value,
                                boundary: lat != null && lon != null ? { id: "coordinates", kind: "circle", center: [lat, lon], radiusKm: coordRadius } : null,
                            })
                        }
                    />
                    {!hideRadius && (
                    <InputNumber
                        label="Radius (km)"
                        defaultValue={defaultRadiusKm}
                        minValue={defaultRadiusKm < 1 ? 0.05 : 1}
                        maxValue={300}
                        step={defaultRadiusKm < 1 ? 0.05 : 5}
                        onChange={(radiusKm) => {
                            setCoordRadius(radiusKm);
                            if (value.boundary?.kind === "circle") onChange({ ...value, boundary: { ...value.boundary, radiusKm } });
                        }}
                    />
                    )}
                </TabPanel>
            </Tabs>
        </div>
    );
}
