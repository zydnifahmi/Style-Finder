import { useState, useRef, useEffect, DragEvent, ChangeEvent, MouseEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  Sparkles, 
  Search, 
  Tag, 
  Shirt, 
  ExternalLink,
  RefreshCw,
  Compass,
  Sliders,
  AlertCircle,
  Trash2,
  Calendar,
  Bookmark
} from "lucide-react";
import { PRESET_OUTFITS } from "./data";
import { StylingAnalysis, ArchivedLook } from "./types";

export default function App() {
  const [activeTab, setActiveTab] = useState<"scanner" | "archive">("scanner");
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>("parisian-chic");
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [customImageSrc, setCustomImageSrc] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<StylingAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  
  // Archiving system states
  const [archive, setArchive] = useState<ArchivedLook[]>(() => {
    try {
      const stored = localStorage.getItem("STYLE_LENS_ARCHIVE");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [selectedArchivedLookId, setSelectedArchivedLookId] = useState<string | null>(null);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  // Staggered status messages during model assessment
  const [loadingStep, setLoadingStep] = useState(0);
  const loadingPhrases = [
    "Uploading visual pixels to Google Gemini...",
    "Isolating garment outlines and individual items...",
    "Matching fabric textures with archival design catalogs...",
    "Analyzing overall color harmonies and style category...",
    "Formulating retail recommendations and price estimate cards..."
  ];

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Synchronize result display when presets are selected (in Scanner tab)
  useEffect(() => {
    if (selectedPresetId && activeTab === "scanner") {
      const found = PRESET_OUTFITS.find(o => o.id === selectedPresetId);
      if (found) {
        setCustomImageSrc(found.imageUrl);
        setAnalysisResult(found.sampleAnalysis);
        setCustomFile(null);
        setAnalysisError(null);
      }
    }
  }, [selectedPresetId, activeTab]);

  // Automatically select the first archived item when entering Archive tab
  useEffect(() => {
    if (activeTab === "archive" && archive.length > 0 && !selectedArchivedLookId) {
      setSelectedArchivedLookId(archive[0].id);
    }
  }, [activeTab, archive, selectedArchivedLookId]);

  // Loading text cycling
  useEffect(() => {
    let interval: any;
    if (isAnalyzing) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % loadingPhrases.length);
      }, 2500);
    } else {
      setLoadingStep(0);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  // Handle Drag & Drop events
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  // Convert uploaded files to base64 images to send to backend API
  const processSelectedFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setAnalysisError("Invalid file type. Please upload an image (PNG, JPG, HEIC, WEBP).");
      return;
    }
    
    // Max 15MB file size limit to prevent body-parser rejection
    if (file.size > 15 * 1024 * 1024) {
      setAnalysisError("File is too large (maximum 15MB). Please choose a smaller image.");
      return;
    }

    setCustomFile(file);
    setSelectedPresetId(null);
    setAnalysisResult(null);
    setAnalysisError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      setCustomImageSrc(src);
      triggerImageAnalysis(src);
    };
    reader.readAsDataURL(file);
  };

  const triggerImageAnalysis = async (base64Image: string) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ image: base64Image }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to analyze clothing styles");
      }

      setAnalysisResult(data);
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err.message || "An error occurred while connecting to the fashion intelligence engine.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handle saving the current scan look to Archive
  const handleSaveToArchive = () => {
    if (!analysisResult || !customImageSrc) return;

    // Evaluate duplicates
    const isAlreadySaved = archive.some(
      (look) => look.analysis.styleAesthetic === analysisResult.styleAesthetic && look.imageUrl === customImageSrc
    );

    if (isAlreadySaved) {
      setSaveSuccessMessage("Look is already archived.");
      setTimeout(() => setSaveSuccessMessage(null), 3000);
      return;
    }

    const currentTitle = selectedPresetId 
      ? (PRESET_OUTFITS.find(o => o.id === selectedPresetId)?.title || analysisResult.styleAesthetic)
      : (customFile ? customFile.name.replace(/\.[^/.]+$/, "") : `Style Analysis - ${analysisResult.styleAesthetic}`);

    const newLook: ArchivedLook = {
      id: Date.now().toString(),
      title: currentTitle,
      timestamp: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }),
      imageUrl: customImageSrc,
      analysis: JSON.parse(JSON.stringify(analysisResult))
    };

    const updated = [newLook, ...archive];
    setArchive(updated);
    localStorage.setItem("STYLE_LENS_ARCHIVE", JSON.stringify(updated));
    setSaveSuccessMessage("Saved successfully to your Archive!");
    setTimeout(() => setSaveSuccessMessage(null), 3500);
  };

  // Handle deleting a look from Archive
  const handleDeleteFromArchive = (id: string, e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const updated = archive.filter(look => look.id !== id);
    setArchive(updated);
    localStorage.setItem("STYLE_LENS_ARCHIVE", JSON.stringify(updated));
    
    if (selectedArchivedLookId === id) {
      setSelectedArchivedLookId(updated.length > 0 ? updated[0].id : null);
    }
  };

  const handleManualUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const formatGoogleShoppingUrl = (query: string) => {
    return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(query)}`;
  };

  // Compute what details and image show in the right inspection page
  const displayedAnalysis = activeTab === "scanner" 
    ? analysisResult 
    : archive.find(l => l.id === selectedArchivedLookId)?.analysis;
  
  const displayedImageSrc = activeTab === "scanner"
    ? customImageSrc
    : archive.find(l => l.id === selectedArchivedLookId)?.imageUrl;

  const rightPaneHasData = activeTab === "scanner"
    ? (analysisResult !== null)
    : (selectedArchivedLookId !== null && archive.some(l => l.id === selectedArchivedLookId));

  return (
    <div className="min-h-screen bg-[#F9F7F2] text-[#1A1A1A] font-serif flex flex-col selection:bg-[#1A1A1A] selection:text-white">
      
      {/* Top Editorial Navigation Bar */}
      <header className="flex flex-col sm:flex-row justify-between items-center px-6 sm:px-10 py-6 border-b border-[#1A1A1A]/10 bg-[#F9F7F2]">
        <div className="flex flex-col sm:items-start items-center mb-4 sm:mb-0">
          <div className="text-2xl font-black tracking-tighter uppercase italic flex items-center gap-2">
            <Shirt className="h-5 w-5 text-[#1A1A1A]" />
            StyleLens
          </div>
          <p className="text-[9px] font-sans uppercase tracking-[0.3em] text-[#8E8B82] mt-1">
            Multimodal Fashion & Brand Recognizer
          </p>
        </div>

        <nav className="flex items-center gap-6 sm:gap-8 text-[10px] uppercase tracking-[0.2em] font-sans font-bold">
          <button 
            type="button"
            onClick={() => setActiveTab("scanner")}
            className={`cursor-pointer transition-all pb-1 focus:outline-none ${
              activeTab === "scanner" 
                ? "border-b-2 border-[#1A1A1A] text-[#1A1A1A]" 
                : "opacity-40 hover:opacity-100 text-[#1A1A1A]"
            }`}
          >
            Scanner
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab("archive")}
            className={`cursor-pointer transition-all pb-1 focus:outline-none ${
              activeTab === "archive" 
                ? "border-b-2 border-[#1A1A1A] text-[#1A1A1A]" 
                : "opacity-40 hover:opacity-100 text-[#1A1A1A]"
            }`}
          >
            Archive ({archive.length})
          </button>
        </nav>

        <div className="hidden md:flex items-center gap-2 text-xs font-sans">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-[9px] text-[#8E8B82] uppercase tracking-wider">Atelier Core Active</span>
        </div>
      </header>

      {/* Main Dual Pane Layout Container */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* LEFT PANE: Conditional Render for Scanner vs Archive List */}
        <div className="w-full lg:w-[55%] p-6 sm:p-8 lg:p-10 flex flex-col gap-8 overflow-y-auto border-b lg:border-b-0 lg:border-r border-[#1A1A1A]/10">
          
          <AnimatePresence mode="wait">
            
            {activeTab === "scanner" ? (
              <motion.div 
                key="scanner-left-panel"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="space-y-8"
              >
                <div className="space-y-2">
                  <span className="text-[10px] font-sans uppercase tracking-[0.3em] text-[#8E8B82] block font-bold">
                    AI Outfit Analyzer
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1A1A1A] leading-tight font-serif italic font-light">
                    Deconstruct Silhouette, Brand & Pricing
                  </h2>
                  <p className="text-stone-600 font-sans text-xs sm:text-sm font-light leading-relaxed max-w-xl">
                    Provide a photo of any street layout or designer wear. Our visual analyzer isolates garments, returns likely brands, estimates the price tags, and provides search-grounded shopping alternatives.
                  </p>
                </div>

                {/* Image Scan Area with Sharp Design Borders */}
                <div 
                  id="upload-dropzone"
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`relative aspect-[4/3] sm:aspect-[16/10] bg-white border border-[#1A1A1A]/10 shadow-lg overflow-hidden transition-all duration-300 flex flex-col items-center justify-center p-6 ${
                    isDragging 
                      ? "bg-stone-50 border-[#1A1A1A] scale-[0.99] ring-2 ring-[#1A1A1A]/5" 
                      : "hover:border-[#1A1A1A]/30"
                  }`}
                >
                  <input 
                    ref={fileInputRef}
                    type="file" 
                    accept="image/*" 
                    onChange={handleFileInputChange} 
                    className="hidden" 
                  />

                  <AnimatePresence mode="wait">
                    {customImageSrc ? (
                      <motion.div 
                        key="image-preview"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 w-full h-full group"
                      >
                        <img 
                          src={customImageSrc} 
                          alt="Current Style Scan" 
                          className="w-full h-full object-cover grayscale-[15%] transition-all duration-500 ease-out"
                        />
                        
                        {/* Styling Highlights Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
                        
                        {/* Current Scan Indicator Label in Editorial Box */}
                        <div className="absolute bottom-6 left-6 bg-white p-4 max-w-[280px] shadow-lg border border-[#1A1A1A]/10">
                          <p className="text-[9px] font-sans uppercase tracking-[0.25em] mb-1.5 opacity-50 font-bold">Current Scan Frame</p>
                          <h3 className="text-lg leading-tight font-serif italic text-[#1A1A1A] uppercase tracking-tight">
                            {selectedPresetId 
                              ? PRESET_OUTFITS.find(o => o.id === selectedPresetId)?.title 
                              : customFile ? customFile.name : "Uploaded Style Portrait"
                            }
                          </h3>
                        </div>

                        {/* Dark overlay with Action suggestions on hover */}
                        <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4">
                          <p className="text-[#F9F7F2]/80 text-xs uppercase tracking-widest font-sans font-bold">Upload Alternative Outfit Photo</p>
                          <button
                            type="button"
                            onClick={handleManualUploadClick}
                            className="px-6 py-3 bg-[#1A1A1A] hover:bg-stone-800 text-[#F9F7F2] text-[10px] uppercase tracking-widest font-sans font-bold transition-all flex items-center gap-1.5 border border-[#1A1A1A]"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Upload Photo
                          </button>
                        </div>

                        {/* Quick reset button visible in top right always */}
                        <button
                          type="button"
                          onClick={() => {
                            setCustomFile(null);
                            setCustomImageSrc(null);
                            setAnalysisResult(null);
                            setSelectedPresetId(null);
                          }}
                          className="absolute top-4 right-4 h-9 w-9 bg-white text-stone-800 hover:bg-[#F2EFE9] flex items-center justify-center shadow-md transition-all border border-[#1A1A1A]/10 focus:outline-none"
                          title="Clear Photo"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>
                      </motion.div>
                    ) : (
                      <motion.div 
                        key="upload-prompt"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex flex-col items-center text-center space-y-4 max-w-sm px-4"
                      >
                        <div className="h-12 w-12 bg-[#F9F7F2] border border-[#1A1A1A]/15 flex items-center justify-center text-stone-500">
                          <Upload className="h-5 w-5 text-[#1A1A1A]" />
                        </div>
                        <div>
                          <h3 className="font-serif italic text-[#1A1A1A] text-lg">Upload Street Style Shot</h3>
                          <p className="text-[11px] font-sans text-stone-500 mt-1.5 leading-relaxed tracking-wider uppercase">
                            Supports JPG, PNG, WEBP — MAX 15MB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleManualUploadClick}
                          className="px-6 py-3 bg-[#1A1A1A] hover:bg-stone-800 text-[#F9F7F2] text-[10px] font-bold uppercase tracking-[0.2em] font-sans shadow-sm transition-all flex items-center gap-2"
                        >
                          Select File
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Aesthetic Fine Lines for Photographic Frame look */}
                  <div className="absolute top-4 left-4 w-3 h-3 border-t border-l border-[#1A1A1A]/20 pointer-events-none" />
                  <div className="absolute top-4 right-4 w-3 h-3 border-t border-r border-[#1A1A1A]/20 pointer-events-none" />
                  <div className="absolute bottom-4 left-4 w-3 h-3 border-b border-l border-[#1A1A1A]/20 pointer-events-none" />
                  <div className="absolute bottom-4 right-4 w-3 h-3 border-b border-r border-[#1A1A1A]/20 pointer-events-none" />
                </div>

                {/* Quick Trigger Preset Lookbook Grid */}
                <div className="bg-white border border-[#1A1A1A]/10 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#1A1A1A]/5 pb-3">
                    <h3 className="text-xs font-sans uppercase tracking-[0.25em] text-[#1A1A1A] font-bold inline-flex items-center gap-1.5">
                      <Compass className="h-4 w-4 text-[#8E8B82]" />
                      EDITORIAL LOOKBOOKS ARCHIVE
                    </h3>
                    <span className="text-[9px] font-sans text-[#8E8B82] uppercase tracking-wider font-semibold">
                      Click to browse instantly
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    {PRESET_OUTFITS.map((outfit) => {
                      const isActive = selectedPresetId === outfit.id;
                      return (
                        <button
                          type="button"
                          key={outfit.id}
                          onClick={() => {
                            setSelectedPresetId(outfit.id);
                            setCustomFile(null);
                          }}
                          className={`relative group overflow-hidden aspect-[3/4] border transition-all focus:outline-none ${
                            isActive 
                              ? "border-[#1A1A1A] ring-1 ring-[#1A1A1A]" 
                              : "border-[#1A1A1A]/10 opacity-70 hover:opacity-100"
                          }`}
                        >
                          <img 
                            src={outfit.imageUrl} 
                            alt={outfit.title}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-black/35 group-hover:bg-black/20 transition-colors" />
                          <div className="absolute inset-x-2.5 bottom-2 text-left">
                            <p className="text-[9px] font-sans font-bold tracking-[0.1em] text-white uppercase truncate">
                              {outfit.title.replace("Minimalist ", "").replace(" Vintage", "").replace(" Quiet", "")}
                            </p>
                            <p className="text-[8px] font-sans text-white/75 truncate tracking-normal font-light">
                              {outfit.sourceName}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="archive-left-panel"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <span className="text-[10px] font-sans uppercase tracking-[0.3em] text-[#8E8B82] block font-bold">
                    KEEPSAKE JOURNAL
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1A1A1A] leading-tight font-serif italic font-light">
                    Your Saved Style Archive
                  </h2>
                  <p className="text-stone-600 font-sans text-xs sm:text-sm font-light leading-relaxed max-w-xl">
                    Revisit styles you've recorded. Clicking any item brings its complete metadata breakdown, original specs, and online shopping purchase matches to the right sidebar.
                  </p>
                </div>

                {archive.length === 0 ? (
                  <div className="bg-white border border-[#1A1A1A]/10 p-10 sm:p-14 text-center space-y-5 shadow-sm">
                    <div className="h-12 w-12 bg-[#F9F7F2] border border-[#1A1A1A]/10 flex items-center justify-center mx-auto text-stone-400">
                      <Bookmark className="h-5 w-5 text-[#1A1A1A]/60" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-serif italic text-lg text-[#1A1A1A]">No Archived Looks Found</h3>
                      <p className="text-xs font-sans text-stone-500 leading-relaxed max-w-xs mx-auto uppercase tracking-wide">
                        You haven't saved any custom scans or preset outfits to your archive yet.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("scanner")}
                      className="px-6 py-3 bg-[#1A1A1A] text-[#F9F7F2] hover:bg-stone-800 text-[10px] font-bold uppercase tracking-[0.2em] font-sans shadow-sm transition-all"
                    >
                      Return to Outfit Scanner
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {archive.map((look) => {
                      const isSelected = selectedArchivedLookId === look.id;
                      return (
                        <div
                          key={look.id}
                          onClick={() => setSelectedArchivedLookId(look.id)}
                          className={`bg-white border p-4 cursor-pointer transition-all duration-300 flex flex-col justify-between group ${
                            isSelected 
                              ? "border-[#1A1A1A] shadow-md ring-1 ring-[#1A1A1A]/15" 
                              : "border-[#1A1A1A]/10 hover:border-[#1A1A1A]/20 hover:shadow-sm"
                          }`}
                        >
                          <div className="flex gap-4">
                            {/* Card Image Thumbnail */}
                            <div className="w-16 h-20 bg-stone-100 flex-shrink-0 overflow-hidden border border-stone-200">
                              <img 
                                src={look.imageUrl} 
                                alt={look.title} 
                                className="w-full h-full object-cover grayscale-[10%]"
                              />
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div className="space-y-1">
                                <span className="px-1.5 py-0.5 border border-[#1A1A1A]/15 bg-[#F9F7F2] text-[#1A1A1A] text-[7px] font-sans font-extrabold tracking-[0.2em] uppercase inline-block truncate max-w-full">
                                  {look.analysis.styleAesthetic}
                                </span>
                                <h4 className="font-bold text-stone-900 text-sm font-serif line-clamp-1 italic">
                                  {look.title}
                                </h4>
                              </div>
                              
                              <div className="flex items-center gap-1.5 text-[9px] font-sans text-stone-400">
                                <Calendar className="h-3 w-3 text-[#8E8B82]" />
                                <span className="font-semibold">{look.timestamp}</span>
                              </div>
                            </div>
                          </div>

                          {/* Controls */}
                          <div className="flex items-center justify-between border-t border-[#1A1A1A]/5 mt-4 pt-2.5">
                            <span className="text-[9px] font-sans font-extrabold tracking-wider text-[#1A1A1A] uppercase opacity-75">
                              Rating: {look.analysis.overallRating.split('•')[0].split('/')[0].trim()}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteFromArchive(look.id, e)}
                              className="p-1 text-stone-400 hover:text-red-700 hover:bg-red-50/50 transition-all rounded"
                              title="Delete Look"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}
            
          </AnimatePresence>

        </div>

        {/* RIGHT PANE: Analysis Results Panel styled in #F2EFE9 Warm Beige */}
        <div className="w-full lg:w-[45%] bg-[#F2EFE9] p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-y-auto">
          
          <AnimatePresence mode="wait">
            
            {/* STATE 1: Model Scanning & Progress Feed (Only in Scanner path) */}
            {activeTab === "scanner" && isAnalyzing && (
              <motion.div 
                key="loading-board"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="flex-1 flex flex-col items-center justify-center space-y-8 py-12 text-center header-editorial-loading"
              >
                {/* Vintage Circular Loader */}
                <div className="relative flex items-center justify-center">
                  <div className="h-16 w-16 border-b border-t border-[#1A1A1A] rounded-full animate-spin" />
                  <Shirt className="absolute h-6 w-6 text-[#1A1A1A] animate-pulse" />
                </div>
                
                <div className="space-y-3 max-w-sm mx-auto">
                  <span className="text-[9px] font-sans uppercase tracking-[0.3em] font-bold text-[#8E8B82]">
                    DESTRUCTURING FABRICS
                  </span>
                  <h3 className="text-2xl font-serif italic text-[#1A1A1A] font-light">
                    Decrypting Atelier Metadata...
                  </h3>
                  <p className="text-xs font-sans text-stone-600 font-light leading-relaxed">
                    Analyzing fashion genre silhouette matrices and assessing label valuation scores.
                  </p>
                </div>

                {/* Plain Fine Line Progress Scale */}
                <div className="w-full max-w-xs bg-[#1A1A1A]/10 h-[1px] relative overflow-hidden">
                  <motion.div 
                    className="bg-[#1A1A1A] h-full absolute left-0 top-0"
                    animate={{ width: `${(loadingStep + 1) * 20}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                
                {/* Loader status subtitle loop */}
                <div className="h-8 overflow-hidden">
                  <motion.p 
                    key={loadingStep}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="text-[10px] font-sans uppercase tracking-widest text-[#8E8B82] font-semibold italic"
                  >
                    {loadingPhrases[loadingStep]}
                  </motion.p>
                </div>
              </motion.div>
            )}

            {/* STATE 2: Fashion Breakdown Dashboard */}
            {(!isAnalyzing || activeTab === "archive") && rightPaneHasData && displayedAnalysis && (
              <motion.div 
                key="results-board"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-8 flex-1 flex flex-col justify-between"
              >
                
                {/* Aesthetic Theme Profile Header block */}
                <div className="border-b border-[#1A1A1A]/10 pb-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="p-2 border border-[#1A1A1A]/20 bg-white text-[#1A1A1A] text-[9px] font-sans font-extrabold tracking-[0.25em] uppercase">
                      {displayedAnalysis.styleAesthetic}
                    </span>
                    
                    <div className="flex items-center gap-1.5 uppercase font-sans text-[10px] font-bold text-[#1A1A1A]">
                      <span className="opacity-50">STYLING SCORE:</span>
                      <span className="font-mono tracking-tight font-black">{displayedAnalysis.overallRating}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <h3 className="text-3xl italic font-serif leading-tight font-light text-[#1A1A1A]">
                      Aesthetic Assessment
                    </h3>

                    {/* Handle archive persistence trigger in scanner */}
                    {activeTab === "scanner" && (
                      <div className="flex flex-col items-stretch sm:items-end">
                        <button
                          type="button"
                          onClick={handleSaveToArchive}
                          className="px-4 py-2 bg-[#1A1A1A] hover:bg-stone-800 text-white text-[9px] font-sans font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-1.5 relative"
                        >
                          <Bookmark className="h-3 w-3" />
                          Save Look
                        </button>
                        {saveSuccessMessage && (
                          <span className="text-[10px] font-sans text-stone-600 mt-1.5 block max-w-xs text-left sm:text-right font-medium animate-pulse">
                            {saveSuccessMessage}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <p className="text-stone-700 font-sans text-xs sm:text-sm font-light leading-relaxed">
                    {displayedAnalysis.aestheticDetails}
                  </p>
                </div>

                {/* Identified Pieces list */}
                <div className="space-y-6 flex-1">
                  <div className="flex items-center justify-between border-b border-[#1A1A1A]/5 pb-2">
                    <h4 className="text-[10px] font-sans uppercase font-bold tracking-[0.3em] text-[#8E8B82]">
                      DETAILED GARMENT BREAKDOWN ({displayedAnalysis.items.length})
                    </h4>
                    <span className="text-[9px] font-sans text-stone-400 flex items-center gap-1 uppercase tracking-widest font-semibold">
                      {activeTab === "scanner" ? "Active Scanner Mode" : "Archived Specification"}
                    </span>
                  </div>

                  <div className="space-y-6">
                    {displayedAnalysis.items.map((item, idx) => (
                      <motion.div
                        key={item.category + idx}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="pb-6 border-b border-[#1A1A1A]/10 last:border-0 last:pb-0"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          
                          {/* Item Details block */}
                          <div className="space-y-2 flex-1">
                            
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[9px] text-[#8E8B82] border border-[#1A1A1A]/15 px-1 bg-white">
                                0{idx + 1}
                              </span>
                              <h5 className="font-serif italic font-bold text-[#1A1A1A] text-lg leading-snug">
                                {item.category}
                              </h5>
                            </div>

                            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-sans">
                              <div>
                                <span className="text-[#8E8B82] uppercase tracking-[0.2em] text-[8px] font-bold block">Equivalent Label</span>
                                <span className="font-bold text-[#1A1A1A] block truncate">{item.probableBrand}</span>
                              </div>
                              <div>
                                <span className="text-[#8E8B82] uppercase tracking-[0.2em] text-[8px] font-bold block">Estimation Range</span>
                                <span className="font-semibold text-stone-800 block inline-flex items-center gap-0.5">
                                  <Tag className="h-3 w-3 text-[#8E8B82]" />
                                  {item.estimatedPrice}
                                </span>
                              </div>
                            </div>

                            {/* Specifications block */}
                            <div className="bg-white/80 p-3 border border-[#1A1A1A]/5 text-xs font-sans">
                              <span className="text-[8px] text-[#8E8B82] uppercase tracking-[0.2em] font-bold block mb-1">Fabrics & Weaves</span>
                              <p className="text-stone-700 leading-relaxed">{item.colorAndMaterial}</p>
                            </div>

                            {/* Editorial advice comments */}
                            <p className="text-xs text-stone-600 leading-relaxed font-sans font-light italic">
                              <span className="text-[#1A1A1A] font-bold uppercase tracking-wider not-italic text-[8px] block mt-1.5 mb-0.5">Styling Insight:</span>
                              {item.stylingTips}
                            </p>

                          </div>

                          {/* Purchase Link Option */}
                          <div className="sm:self-center">
                            <a
                              href={formatGoogleShoppingUrl(item.shoppingKeywords)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-3 bg-[#1A1A1A] text-white hover:bg-[#8E8B82] text-[10px] uppercase font-sans tracking-[0.15em] font-bold transition-all shadow-sm"
                            >
                              <Search className="h-3 w-3" />
                              Shop Similar
                              <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                            </a>
                          </div>

                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

              </motion.div>
            )}

            {/* STATE 3: API/Model Configuration Handlers & Error Alerts (Only in Scanner Mode) */}
            {activeTab === "scanner" && !isAnalyzing && analysisError && (
              <motion.div 
                key="error-board"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-white/90 border border-red-200/80 p-6 space-y-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-serif italic text-red-950 text-base font-bold">Atelier Connection Interrupted</h4>
                    <p className="text-xs font-sans text-stone-600 leading-relaxed mt-1">
                      {analysisError}
                    </p>
                  </div>
                </div>
                <div className="text-[11px] font-sans text-stone-500 leading-relaxed bg-stone-50 p-4 border border-[#1A1A1A]/5">
                  <strong className="text-stone-700">Setup Suggestion:</strong> If your Gemini API Key is missing, update it in <strong>Settings &gt; Secrets</strong> at the top right of your workspace frame. Meanwhile, you can test immediate outputs by clicking lookbook preset samples on the left directory.
                </div>
              </motion.div>
            )}

            {/* STATE 4: Blank Landing Prompt */}
            {!isAnalyzing && !rightPaneHasData && (
              <motion.div 
                key="blank-board"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center space-y-4 py-12 text-center"
              >
                <div className="h-12 w-12 bg-white border border-[#1A1A1A]/10 flex items-center justify-center text-stone-400">
                  <Sliders className="h-5 w-5 text-[#1A1A1A]/40" />
                </div>
                <div className="space-y-1.5 max-w-xs">
                  <h3 className="font-serif italic text-lg text-[#1A1A1A]">No Model Loaded</h3>
                  <p className="text-xs font-sans text-stone-500 leading-relaxed font-light tracking-wider uppercase">
                    {activeTab === "scanner" 
                      ? "Select a lookbook asset on the left pane or upload raw clothes files to initiate deconstruction"
                      : "Select an archived style card on the left panel directory to explore its deconstruction sheet"
                    }
                  </p>
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          {/* Similar Items Alternative Section - Mimicking Design HTML Grid */}
          <div className="mt-8 pt-8 border-t border-[#1A1A1A]/10">
            <p className="text-[10px] font-sans uppercase font-bold tracking-[0.3em] mb-4 text-[#8E8B82]">
              Archived Fast-Fashion Alternatives
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div className="aspect-[3/4] bg-white p-2 flex flex-col justify-end border border-[#1A1A1A]/5 shadow-sm">
                <div className="w-full h-full bg-[#E5E2DB] mb-2 relative overflow-hidden">
                  <img src="https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&q=80&w=150" className="w-full h-full object-cover grayscale brightness-95" alt="Mango alternative lookup" />
                </div>
                <p className="text-[9px] font-semibold uppercase tracking-tighter text-[#1A1A1A]">Mango Style</p>
                <p className="text-[8px] font-sans opacity-60">$139</p>
              </div>
              <div className="aspect-[3/4] bg-white p-2 flex flex-col justify-end border border-[#1A1A1A]/5 shadow-sm">
                <div className="w-full h-full bg-[#E5E2DB] mb-2 relative overflow-hidden">
                  <img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=150" className="w-full h-full object-cover grayscale brightness-95" alt="Zara alternative lookup" />
                </div>
                <p className="text-[9px] font-semibold uppercase tracking-tighter text-[#1A1A1A]">Zara Basics</p>
                <p className="text-[8px] font-sans opacity-60">$89</p>
              </div>
              <div className="aspect-[3/4] bg-white p-2 flex flex-col justify-end border border-[#1A1A1A]/5 shadow-sm">
                <div className="w-full h-full bg-[#E5E2DB] mb-2 relative overflow-hidden">
                  <img src="https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&q=80&w=150" className="w-full h-full object-cover grayscale brightness-95" alt="Uniqlo alternative lookup" />
                </div>
                <p className="text-[9px] font-semibold uppercase tracking-tighter text-[#1A1A1A]">Uniqlo U</p>
                <p className="text-[8px] font-sans opacity-60">$59</p>
              </div>
            </div>
          </div>

        </div>

      </main>

      {/* Editorial Footer Details */}
      <footer className="h-12 border-t border-[#1A1A1A]/10 px-6 sm:px-10 flex items-center justify-between text-[9px] font-sans uppercase tracking-[0.4em] text-[#8E8B82] bg-[#F9F7F2]">
        <div className="truncate pr-4">SCAN ID: SL-2026-METRO</div>
        <div className="hidden sm:block">AI PROCESSING: GEMINI MULTIMODAL</div>
        <div>© 2026 StyleLens Intel</div>
      </footer>
    </div>
  );
}
