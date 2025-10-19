import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import FloorplanViewer3D from "@/components/FloorplanViewer3D";
import {
  Building2,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils"; // NEW: Import cn for conditional classes

interface ThreeDViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  unitNumber?: string;
  // MODIFIED: This is now part of the gallery
  floorPlanImageUrl?: string;
  onUnitClick?: (unitNumber: string) => void;
  matchedUnitNumbers?: string[];
  prospectContext?: {
    leadId: string;
    contactId: string;
    prospectName: string;
  };
  activeVisitId?: string | null;
  viewedUnitIds?: Set<string>;
  vizMode?: "LIVE" | "GALLERY";
  onSwitchUnit?: (direction: "prev" | "next") => void;
  currentUnitIndex?: number;
  totalUnits?: number;
  // NEW PROPS
  buildingImageUrl?: string;
  galleryImageUrls?: string[];
}

export function ThreeDViewerModal({
  isOpen,
  onClose,
  projectId,
  unitNumber,
  floorPlanImageUrl,
  onUnitClick,
  matchedUnitNumbers = [],
  prospectContext,
  activeVisitId = null,
  viewedUnitIds = new Set(),
  vizMode = "LIVE",
  onSwitchUnit,
  currentUnitIndex = 0,
  totalUnits = 0,
  // NEW
  buildingImageUrl,
  galleryImageUrls = [],
}: ThreeDViewerModalProps) {
  const [activeTab, setActiveTab] = useState<"3d" | "floorplan">("3d");
  // NEW: State to manage the active image in the gallery
  const [activeGalleryImage, setActiveGalleryImage] = useState<string | null>(
    null,
  );

  // Combine the single floor plan URL with the gallery URLs for a unified list
  const allImages = useMemo(() => {
    const images = new Set(galleryImageUrls);
    if (floorPlanImageUrl) {
      images.add(floorPlanImageUrl);
    }
    return Array.from(images);
  }, [floorPlanImageUrl, galleryImageUrls]);

  // Set the first image as active when the modal opens or images change
  useEffect(() => {
    if (isOpen && allImages.length > 0) {
      setActiveGalleryImage(allImages[0]);
    }
  }, [isOpen, allImages]);
  // Reset to 3D tab when unit changes
  useEffect(() => {
    if (unitNumber) {
      setActiveTab("3d");
    }
  }, [unitNumber]);

  // Reset to 3D tab when project changes
  useEffect(() => {
    if (projectId) {
      setActiveTab("3d");
    }
  }, [projectId]);

  // Close modal and reset when isOpen becomes false
  useEffect(() => {
    if (!isOpen) {
      setActiveTab("3d");
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      {/* MODIFIED: Added flex layout to fix the overflow bug */}
      <DialogContent className="max-w-[95vw] max-h-[95vh] w-full h-full p-0 flex flex-col">
        <DialogHeader className="px-6 pt-6 pb-0 flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="font-black uppercase tracking-tight">
              {unitNumber ? `UNIT ${unitNumber}` : "BUILDING VIEWER"}
            </DialogTitle>

            {/* Unit Navigation Controls */}
            {onSwitchUnit && totalUnits > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => onSwitchUnit("prev")}
                  disabled={currentUnitIndex === 0}
                  className="h-8 w-8"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-muted-foreground font-medium px-2">
                  {currentUnitIndex + 1} / {totalUnits}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => onSwitchUnit("next")}
                  disabled={currentUnitIndex === totalUnits - 1}
                  className="h-8 w-8"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as "3d" | "floorplan")}
          // MODIFIED: Make tabs container fill the remaining space
          className="flex-1 flex flex-col min-h-0"
        >
          <TabsList className="mx-6 mt-4 grid w-full max-w-md grid-cols-2 flex-shrink-0">
            <TabsTrigger
              value="3d"
              className="uppercase font-bold flex items-center gap-2"
            >
              <Building2 className="h-4 w-4" />
              3D VIEW
            </TabsTrigger>
            <TabsTrigger
              value="floorplan"
              className="uppercase font-bold flex items-center gap-2"
              disabled={!floorPlanImageUrl}
            >
              <ImageIcon className="h-4 w-4" />
              FLOOR PLAN
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="3d"
            className="flex-1 mt-0 data-[state=active]:flex"
          >
            {/* NEW: Split-pane layout for 3D View */}
            <div className="flex w-full h-full">
              {/* Left Pane: Building Image */}
              {buildingImageUrl && (
                <div className="w-[300px] flex-shrink-0 bg-muted/20 p-4 border-r">
                  <img
                    src={buildingImageUrl}
                    alt="Building Exterior"
                    className="w-full h-full object-cover rounded-md"
                  />
                </div>
              )}
              {/* Right Pane: 3D Viewer */}
              <div className="flex-1 w-full h-full relative">
                <FloorplanViewer3D
                  projectId={projectId}
                  unitNumber={unitNumber}
                  embedded={true}
                  onUnitClick={onUnitClick}
                  matchedUnitNumbers={matchedUnitNumbers}
                  prospectContext={prospectContext}
                  activeVisitId={activeVisitId}
                  viewedUnitIds={viewedUnitIds}
                  vizMode={vizMode}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent
            value="floorplan"
            // MODIFIED: Use flexbox to structure the gallery
            className="flex-1 mt-0 data-[state=active]:flex flex-col items-center justify-center bg-muted/20 p-6 gap-4"
          >
            {/* NEW: Floor Plan Gallery Implementation */}
            {allImages.length > 0 && activeGalleryImage ? (
              <>
                {/* Main Image Viewer */}
                <div className="flex-1 w-full h-full flex items-center justify-center min-h-0">
                  <img
                    src={activeGalleryImage}
                    alt="Floor Plan or Interior"
                    className="max-w-full max-h-full object-contain rounded-lg shadow-xl"
                  />
                </div>
                {/* Thumbnail Strip */}
                {allImages.length > 1 && (
                  <div className="flex-shrink-0 flex items-center gap-2 p-2 bg-background/50 rounded-md border">
                    {allImages.map((url, index) => (
                      <div
                        key={index}
                        className="w-16 h-16 cursor-pointer"
                        onClick={() => setActiveGalleryImage(url)}
                      >
                        <img
                          src={url}
                          alt={`Thumbnail ${index + 1}`}
                          className={cn(
                            "w-full h-full object-cover rounded",
                            activeGalleryImage === url
                              ? "ring-2 ring-primary ring-offset-2"
                              : "opacity-60 hover:opacity-100",
                          )}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center text-muted-foreground">
                <ImageIcon className="h-16 w-16 mx-auto mb-4 opacity-20" />
                <p className="text-sm uppercase font-bold">
                  NO FLOOR PLAN IMAGE AVAILABLE
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
