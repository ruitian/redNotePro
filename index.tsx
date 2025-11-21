import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { GoogleGenAI } from "@google/genai";
import { 
  Download, 
  Wand2, 
  Upload, 
  Trash2,
  Type,
  Palette,
  Layout,
  Image as ImageIcon,
  SlidersHorizontal,
  Loader2,
  Smartphone,
  Monitor,
  Square,
  RectangleVertical,
  RefreshCw
} from "lucide-react";

// --- Types & Configuration ---

type LayoutType = 'quote' | 'modern' | 'pop';

interface StyleConfig {
  id: string;
  name: string;
  icon: string;
  layout: LayoutType;
  fontFamily: 'serif' | 'sans';
  prompt: string; 
  defaultBg: string; 
  textColor: string;
  accentColor?: string; // For decorations
  textShadow?: string;  // Custom CSS text shadow
}

interface AspectRatioConfig {
  id: string;
  label: string;
  width: number;
  height: number;
  apiRatio: "3:4" | "9:16" | "1:1" | "16:9";
  icon: React.ReactNode;
}

const ASPECT_RATIOS: AspectRatioConfig[] = [
  { 
    id: "3:4", 
    label: "3:4", 
    width: 450, 
    height: 600, 
    apiRatio: "3:4",
    icon: <RectangleVertical className="w-4 h-5" />
  },
  { 
    id: "9:16", 
    label: "9:16", 
    width: 338, 
    height: 600, 
    apiRatio: "9:16",
    icon: <Smartphone className="w-3 h-5" />
  },
  { 
    id: "1:1", 
    label: "1:1", 
    width: 500, 
    height: 500, 
    apiRatio: "1:1",
    icon: <Square className="w-4 h-4" />
  },
  { 
    id: "16:9", 
    label: "16:9", 
    width: 600, 
    height: 338, 
    apiRatio: "16:9",
    icon: <Monitor className="w-5 h-3" />
  }
];

const STYLES: StyleConfig[] = [
  {
    id: "intellectual-green",
    name: "知性绿",
    icon: "🌿",
    layout: "quote",
    fontFamily: "serif",
    prompt: "Dark emerald green solid texture, slight paper grain, high quality, elegant, no text",
    defaultBg: "#2F5F56",
    textColor: "#FFFFFF",
    accentColor: "rgba(255,255,255,0.3)"
  },
  {
    id: "immersive-black",
    name: "沉浸黑",
    icon: "⚫",
    layout: "quote",
    fontFamily: "serif",
    prompt: "Matte black texture, premium cardstock, subtle noise, minimalist, no text",
    defaultBg: "#111111",
    textColor: "#E5E5E5",
    accentColor: "rgba(255,255,255,0.2)"
  },
  {
    id: "magazine-photo",
    name: "杂志感",
    icon: "📰",
    layout: "modern",
    fontFamily: "sans",
    prompt: "Atmospheric lifestyle photography background, dark moody lighting, coffee shop or desk setup, blurred background, high quality, no text",
    defaultBg: "#3E3128", // Dark Brown fallback
    textColor: "#FFFFFF",
    accentColor: "#FFFFFF"
  },
  {
    id: "dopamine-pop",
    name: "多巴胺",
    icon: "🍬",
    layout: "pop",
    fontFamily: "sans",
    prompt: "Abstract colorful memphis shapes, bright white background, pop art style, vibrant, no text",
    defaultBg: "#FFF1F2",
    textColor: "#FF4D4F",
    textShadow: "3px 3px 0px #000000" // Pop art shadow
  },
  {
    id: "minimal-white",
    name: "极简白",
    icon: "⚪",
    layout: "modern",
    fontFamily: "serif",
    prompt: "Clean white minimal wall texture, soft shadow from window, bright, no text",
    defaultBg: "#FFFFFF",
    textColor: "#1F2937",
    accentColor: "#000000"
  },
  {
    id: "tech-blue",
    name: "科技蓝",
    icon: "🔵",
    layout: "modern",
    fontFamily: "sans",
    prompt: "Deep blue gradient, technology abstract geometric lines, subtle glow, no text",
    defaultBg: "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)",
    textColor: "#FFFFFF",
    accentColor: "#60A5FA"
  }
];

declare const html2canvas: any;

// --- Draggable Component ---
interface DraggableBoxProps {
  id: string;
  children: React.ReactNode;
  className?: string;
  offset: { x: number; y: number };
  onDrag: (id: string, x: number, y: number) => void;
  disabled?: boolean;
}

const DraggableBox: React.FC<DraggableBoxProps> = ({ id, children, className = "", offset, onDrag, disabled = false }) => {
  const handleMouseDown = (e: React.MouseEvent) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    
    const startX = e.clientX;
    const startY = e.clientY;
    const initialOffset = offset;

    const onMouseMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      onDrag(id, initialOffset.x + dx, initialOffset.y + dy);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div 
      className={`relative cursor-move select-none ${className} group hover:z-50 active:cursor-grabbing`}
      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      onMouseDown={handleMouseDown}
    >
      {/* Hover Indicator */}
      <div className="absolute inset-0 border border-transparent group-hover:border-blue-400/50 group-hover:border-dashed pointer-events-none rounded-sm transition-colors" />
      {children}
    </div>
  );
};

function App() {
  // --- State ---
  const [selectedStyle, setSelectedStyle] = useState<StyleConfig>(STYLES[0]);
  const [selectedRatio, setSelectedRatio] = useState<AspectRatioConfig>(ASPECT_RATIOS[0]);
  
  // Content State
  const [title, setTitle] = useState("最重要的任务\n永远只有一个");
  const [subtitle, setSubtitle] = useState("VOL.01 | 2025");
  const [tags, setTags] = useState("超级全！快收藏！");
  const [author, setAuthor] = useState("阿星 AI工作室");
  const [bodyText, setBodyText] = useState("判断一件事情是否真的重要，标准只有一个：是否对目标（无论是长期还是短期）的实现有益。\n\n在生活中，我会遇到很多自己想做或想要的东西，乱花渐欲不知道怎么开始？");
  
  // Appearance State
  const [titleSize, setTitleSize] = useState(48);
  const [bodySize, setBodySize] = useState(18);
  const [customBgColor, setCustomBgColor] = useState("");
  const [customTextColor, setCustomTextColor] = useState("");
  const [overlayOpacity, setOverlayOpacity] = useState(20); // 0 to 100
  const [fontFamily, setFontFamily] = useState<'serif' | 'sans'>('serif');
  
  // Drag State
  const [offsets, setOffsets] = useState<Record<string, {x: number, y: number}>>({});

  // Image State
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Initialize font family when style changes
  useEffect(() => {
    setFontFamily(selectedStyle.fontFamily);
    // Reset offsets when style changes to avoid elements being lost
    setOffsets({});
  }, [selectedStyle]);

  // --- Handlers ---

  const handleStyleSelect = (style: StyleConfig) => {
    setSelectedStyle(style);
    // Reset opacity based on style type for better UX
    if (style.layout === 'modern') {
      setOverlayOpacity(30); 
    } else if (style.layout === 'pop') {
      setOverlayOpacity(0); 
    } else {
      setOverlayOpacity(0); 
    }
  };

  const handleGenerateBackground = async () => {
    setIsGenerating(true);
    try {
      const prompt = `${selectedStyle.prompt}. Context: Social media cover image background for topic "${title.replace(/\n/g, ' ')}". High quality, aesthetic, ${selectedRatio.apiRatio} aspect ratio.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] },
        config: {
          imageConfig: {
            aspectRatio: selectedRatio.apiRatio,
          }
        }
      });

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const imgData = part.inlineData;
          setBackgroundImage(`data:${imgData.mimeType};base64,${imgData.data}`);
          break;
        }
      }
    } catch (error) {
      console.error("Generation failed", error);
      alert("生成背景失败，请重试。");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setBackgroundImage(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDownload = async () => {
    if (!previewRef.current) return;
    
    // Wait for images to load
    const images = previewRef.current.getElementsByTagName('img');
    await Promise.all(Array.from(images).map((img: HTMLImageElement) => {
      if (img.complete) return Promise.resolve();
      return new Promise(resolve => { 
        img.onload = () => resolve(null); 
        img.onerror = () => resolve(null); 
      });
    }));
    
    try {
      const canvas = await html2canvas(previewRef.current, {
        scale: 3, // Higher resolution for clear text
        useCORS: true,
        backgroundColor: null,
        allowTaint: true,
        logging: false,
        width: selectedRatio.width,
        height: selectedRatio.height
      });
      
      const link = document.createElement("a");
      link.download = `rednote-${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png", 1.0);
      link.click();
    } catch (err) {
      console.error("Download failed", err);
      alert("下载图片失败，请重试。");
    }
  };

  const clearImage = () => setBackgroundImage(null);
  
  const resetOffsets = () => setOffsets({});

  const handleDrag = (id: string, x: number, y: number) => {
    setOffsets(prev => ({
      ...prev,
      [id]: { x, y }
    }));
  };

  // --- Render Helpers ---

  const bgStyle = backgroundImage 
    ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: customBgColor || selectedStyle.defaultBg };
  
  const textColor = customTextColor || selectedStyle.textColor;
  const fontClass = fontFamily === 'serif' ? 'font-serif-sc' : 'font-sans-sc';

  // --- Layout Components ---

  const QuoteLayout = () => (
    <div className="relative z-10 h-full flex flex-col p-8 text-center justify-between">
       {/* Top Meta */}
       <DraggableBox 
         id="subtitle" 
         className="w-full"
         offset={offsets["subtitle"] || {x:0, y:0}}
         onDrag={handleDrag}
         disabled={isGenerating}
       >
         <div className="flex justify-between items-center text-[10px] opacity-60 tracking-widest uppercase w-full">
            <span>{subtitle.split('|')[0]}</span>
            <span>{subtitle.split('|')[1] || 'REDNOTE'}</span>
         </div>
       </DraggableBox>

       {/* Content Area */}
       <div className="flex-1 flex flex-col justify-center items-center w-full">
          {/* Big Opening Quote */}
          <div className="text-6xl leading-none opacity-40 font-serif mb-4 pointer-events-none select-none" style={{ color: selectedStyle.accentColor }}>
             “
          </div>
          
          {/* Main Title */}
          <DraggableBox 
            id="title" 
            className="mb-6"
            offset={offsets["title"] || {x:0, y:0}}
            onDrag={handleDrag}
            disabled={isGenerating}
          >
            <h1 
              className="font-bold leading-tight tracking-wide whitespace-pre-wrap"
              style={{ 
                 fontSize: `${titleSize}px`,
                 textShadow: selectedStyle.textShadow
              }}
            >
              {title}
            </h1>
          </DraggableBox>

          {/* Separator */}
          <div className="w-12 h-[1px] mb-6 opacity-50" style={{ backgroundColor: textColor }}></div>

          {/* Body Text */}
          <DraggableBox 
            id="body" 
            className="max-w-[90%]"
            offset={offsets["body"] || {x:0, y:0}}
            onDrag={handleDrag}
            disabled={isGenerating}
          >
            <div 
              className="opacity-90 whitespace-pre-wrap leading-relaxed"
              style={{ fontSize: `${bodySize}px` }}
            >
              {bodyText}
            </div>
          </DraggableBox>

          {/* Closing Quote */}
           <div className="text-4xl leading-none opacity-40 font-serif mt-4 rotate-180 pointer-events-none select-none" style={{ color: selectedStyle.accentColor }}>
             “
          </div>
       </div>

        {/* Footer */}
        <div className="w-full flex flex-col items-center gap-2 mt-4">
          <DraggableBox 
            id="tags"
            offset={offsets["tags"] || {x:0, y:0}}
            onDrag={handleDrag}
            disabled={isGenerating}
          >
            <div className="px-3 py-1 border border-current rounded-full text-[10px] tracking-wider opacity-70 uppercase">
              {tags}
            </div>
          </DraggableBox>
          <DraggableBox 
            id="author"
            offset={offsets["author"] || {x:0, y:0}}
            onDrag={handleDrag}
            disabled={isGenerating}
          >
            <div className="text-[10px] opacity-50">
              @{author}
            </div>
          </DraggableBox>
        </div>
    </div>
  );

  const ModernLayout = () => (
    <div className="relative z-10 h-full flex flex-col p-8 justify-between">
      {/* Header */}
      <DraggableBox 
        id="subtitle" 
        className="mb-4"
        offset={offsets["subtitle"] || {x:0, y:0}}
        onDrag={handleDrag}
        disabled={isGenerating}
      >
        <div className="flex items-center gap-2 border-b border-white/20 pb-4">
           <div className="w-2 h-2 rounded-full bg-red-500"></div>
           <span className="text-xs tracking-widest uppercase opacity-80">{subtitle}</span>
        </div>
      </DraggableBox>

      {/* Main Content - Pushed to bottom mostly */}
      <div className="mt-auto w-full">
        <DraggableBox 
          id="title" 
          className="mb-4"
          offset={offsets["title"] || {x:0, y:0}}
          onDrag={handleDrag}
          disabled={isGenerating}
        >
          <h1 
            className="font-black leading-[1.1] tracking-tight whitespace-pre-wrap"
            style={{ 
              fontSize: `${titleSize}px`,
              textShadow: "0 2px 10px rgba(0,0,0,0.3)"
            }}
          >
            {title}
          </h1>
        </DraggableBox>

        <div className="flex flex-col gap-4">
           <DraggableBox 
             id="body"
             offset={offsets["body"] || {x:0, y:0}}
             onDrag={handleDrag}
             disabled={isGenerating}
           >
             <div className="p-4 backdrop-blur-md bg-white/10 rounded-lg border border-white/10">
                <p 
                  className="opacity-90 whitespace-pre-wrap leading-relaxed"
                  style={{ fontSize: `${bodySize}px` }}
                >
                  {bodyText}
                </p>
             </div>
           </DraggableBox>
           
           <div className="flex justify-between items-end">
              <DraggableBox 
                id="author"
                offset={offsets["author"] || {x:0, y:0}}
                onDrag={handleDrag}
                disabled={isGenerating}
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden border-2 border-white/50">
                     <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${author}`} alt="avatar" className="w-full h-full pointer-events-none" />
                  </div>
                  <div className="flex flex-col">
                     <span className="text-xs font-bold">{author}</span>
                     <span className="text-[8px] opacity-70 uppercase tracking-wider">Creator</span>
                  </div>
                </div>
              </DraggableBox>
              
              <DraggableBox 
                id="tags"
                offset={offsets["tags"] || {x:0, y:0}}
                onDrag={handleDrag}
                disabled={isGenerating}
              >
                <div className="bg-white text-black px-3 py-1 text-xs font-bold rounded-sm shadow-lg">
                   {tags}
                </div>
              </DraggableBox>
           </div>
        </div>
      </div>
    </div>
  );

  const PopLayout = () => (
    <div className="relative z-10 h-full flex flex-col p-6 border-[6px] border-black bg-white/50">
       {/* Pop Header */}
       <DraggableBox 
         id="tags" 
         className="self-start mb-4 z-20"
         offset={offsets["tags"] || {x:0, y:0}}
         onDrag={handleDrag}
         disabled={isGenerating}
       >
         <div className="bg-black text-white inline-block px-3 py-1 text-sm font-black transform -rotate-2 shadow-[4px_4px_0px_rgba(0,0,0,0.2)]">
            {tags}
         </div>
       </DraggableBox>

       {/* Main Title - Very Bold */}
       <DraggableBox 
         id="title" 
         className="mb-6 z-10"
         offset={offsets["title"] || {x:0, y:0}}
         onDrag={handleDrag}
         disabled={isGenerating}
       >
          <div className="relative">
            <h1 
              className="font-black leading-none whitespace-pre-wrap relative"
              style={{ 
                 fontSize: `${titleSize * 1.2}px`, 
                 color: textColor,
                 textShadow: selectedStyle.textShadow || '3px 3px 0px #000'
              }}
            >
              {title}
            </h1>
          </div>
       </DraggableBox>

       {/* Body Card */}
       <DraggableBox 
         id="bodyCard" 
         className="flex-1 z-10"
         offset={offsets["bodyCard"] || {x:0, y:0}}
         onDrag={handleDrag}
         disabled={isGenerating}
       >
         <div className="h-full flex flex-col bg-white border-2 border-black p-4 shadow-[4px_4px_0px_#000] rounded-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-black"></div>
            <div className="mt-2 text-black font-bold whitespace-pre-wrap leading-snug flex-1" style={{ fontSize: `${bodySize}px` }}>
               {bodyText}
            </div>
            
            <div className="mt-6 flex justify-between items-center border-t-2 border-dashed border-gray-300 pt-3">
               <span className="text-xs font-bold text-gray-500 uppercase">{subtitle}</span>
               <span className="font-black text-sm">@{author}</span>
            </div>
         </div>
       </DraggableBox>
       
       {/* Decor - Not Draggable */}
       <div className="absolute bottom-4 right-4 w-12 h-12 bg-yellow-400 rounded-full border-2 border-black z-0 pointer-events-none"></div>
       <div className="absolute top-20 right-8 w-4 h-4 bg-blue-500 border-2 border-black transform rotate-45 pointer-events-none"></div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-800 font-sans-sc">
      
      {/* --- Sidebar (Controls) --- */}
      <div className="w-[400px] bg-white border-r border-slate-200 flex flex-col h-screen overflow-y-auto shrink-0 shadow-xl z-20">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-2xl font-black bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent flex items-center gap-2">
            <Layout className="w-6 h-6 text-red-500" />
            RedNote Pro
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-medium">AI 爆款封面生成器</p>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-6 space-y-8">
            
            {/* 1. Text Input Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 uppercase tracking-wider">
                <Type className="w-4 h-4" />
                内容编辑
              </div>
              
              <div className="space-y-3">
                <div className="relative">
                   <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block ml-1">主标题</label>
                   <textarea 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none text-sm font-medium resize-none h-20"
                    placeholder="输入爆款标题..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block ml-1">副标题 / 刊号</label>
                    <input 
                      type="text"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block ml-1">作者 / 账号</label>
                    <input 
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none text-xs"
                    />
                  </div>
                </div>
                
                <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block ml-1">正文内容</label>
                    <textarea 
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none text-xs resize-none h-24"
                    placeholder="输入正文文案..."
                  />
                </div>

                <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block ml-1">标签 / 徽章</label>
                    <input 
                      type="text"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none text-xs"
                    />
                </div>
              </div>
            </div>

             {/* 2. Ratio Selector */}
             <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 uppercase tracking-wider">
                <Layout className="w-4 h-4" />
                画布比例
              </div>
              <div className="grid grid-cols-4 gap-2">
                {ASPECT_RATIOS.map((ratio) => (
                  <button
                    key={ratio.id}
                    onClick={() => setSelectedRatio(ratio)}
                    className={`flex flex-col items-center justify-center gap-1.5 py-2 rounded-lg border transition-all duration-200 ${
                      selectedRatio.id === ratio.id
                        ? "bg-red-50 border-red-500 text-red-600 shadow-sm"
                        : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <div className={`${selectedRatio.id === ratio.id ? "text-red-500" : "text-slate-400"}`}>
                       {ratio.icon}
                    </div>
                    <span className="text-[10px] font-bold">{ratio.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Style Selector */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 uppercase tracking-wider">
                <Palette className="w-4 h-4" />
                主题风格
              </div>
              <div className="grid grid-cols-3 gap-2">
                {STYLES.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => handleStyleSelect(style)}
                    className={`relative p-2 rounded-xl border text-left transition-all duration-200 group hover:shadow-md ${
                      selectedStyle.id === style.id
                        ? "bg-slate-800 border-slate-800 text-white shadow-lg scale-[1.02]"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <div className="text-xl mb-1">{style.icon}</div>
                    <div className="text-xs font-bold">{style.name}</div>
                  </button>
                ))}
              </div>
            </div>

             {/* 4. Background Controls */}
             <div className="space-y-4">
                <div className="flex items-center justify-between text-sm font-bold text-slate-900 uppercase tracking-wider">
                   <div className="flex items-center gap-2"><ImageIcon className="w-4 h-4" /> 背景设置</div>
                   {backgroundImage && (
                      <button onClick={clearImage} className="text-[10px] text-red-500 hover:underline flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> 清除背景
                      </button>
                   )}
                </div>
                
                <button 
                  onClick={handleGenerateBackground}
                  disabled={isGenerating}
                  className="w-full py-3 px-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-200 hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  {isGenerating ? '正在生成 AI 背景...' : 'AI 智能生成背景'}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="bg-upload"
                    />
                    <label 
                      htmlFor="bg-upload"
                      className="w-full py-2 px-4 bg-white border border-slate-200 text-slate-600 rounded-lg font-medium text-xs hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 cursor-pointer h-full"
                    >
                      <Upload className="w-3 h-3" />
                      上传图片
                    </label>
                  </div>
                  
                  <div className="relative">
                    <label 
                      className="w-full py-2 px-4 bg-white border border-slate-200 text-slate-600 rounded-lg font-medium text-xs hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 cursor-pointer h-full"
                    >
                      <div 
                        className="w-3 h-3 rounded-full border border-slate-300" 
                        style={{ backgroundColor: customBgColor || selectedStyle.defaultBg }}
                      ></div>
                      背景颜色
                      <input 
                        type="color" 
                        value={customBgColor}
                        onChange={(e) => setCustomBgColor(e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                   <div className="flex justify-between">
                      <label className="text-[10px] font-bold text-slate-400 uppercase block ml-1">遮罩透明度</label>
                      <span className="text-[10px] font-bold text-slate-400">{overlayOpacity}%</span>
                   </div>
                   <input 
                    type="range" 
                    min="0" 
                    max="80" 
                    value={overlayOpacity} 
                    onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                    className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                   />
                </div>
             </div>

             {/* 5. Fine Tuning */}
             <div className="space-y-4 pb-8">
                <div className="flex items-center justify-between text-sm font-bold text-slate-900 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                     <SlidersHorizontal className="w-4 h-4" />
                     细节调整
                  </div>
                  <button 
                    onClick={resetOffsets}
                    className="text-[10px] text-blue-500 hover:text-blue-700 flex items-center gap-1 font-medium hover:bg-blue-50 px-2 py-1 rounded"
                    title="重置所有元素位置"
                  >
                    <RefreshCw className="w-3 h-3" /> 重置位置
                  </button>
                </div>

                {/* Font Family Toggle */}
                <div className="bg-slate-100 p-1 rounded-lg flex">
                  <button 
                    onClick={() => setFontFamily('serif')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${fontFamily === 'serif' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    <span className="font-serif-sc">宋体 / 衬线</span>
                  </button>
                  <button 
                    onClick={() => setFontFamily('sans')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${fontFamily === 'sans' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    <span className="font-sans-sc">黑体 / 无衬线</span>
                  </button>
                </div>
                
                {/* Text Color Picker */}
                <div className="relative w-full">
                   <label 
                      className="w-full py-2 px-3 bg-white border border-slate-200 text-slate-600 rounded-lg font-medium text-xs hover:bg-slate-50 transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-2"><Palette className="w-3 h-3"/> 文字颜色</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase opacity-50">{customTextColor || '默认'}</span>
                        <div 
                          className="w-4 h-4 rounded-full border border-slate-300 shadow-sm" 
                          style={{ backgroundColor: textColor }}
                        ></div>
                      </div>
                      <input 
                        type="color" 
                        value={customTextColor}
                        onChange={(e) => setCustomTextColor(e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                    </label>
                </div>

                {/* Sliders with values */}
                <div className="grid grid-cols-2 gap-4">
                   <div>
                     <div className="flex justify-between mb-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">标题大小</label>
                        <span className="text-[10px] font-mono text-slate-400">{titleSize}px</span>
                     </div>
                     <input 
                      type="range" 
                      min="24" 
                      max="120" 
                      value={titleSize} 
                      onChange={(e) => setTitleSize(Number(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                     />
                   </div>
                   <div>
                     <div className="flex justify-between mb-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">正文大小</label>
                        <span className="text-[10px] font-mono text-slate-400">{bodySize}px</span>
                     </div>
                     <input 
                      type="range" 
                      min="12" 
                      max="48" 
                      value={bodySize} 
                      onChange={(e) => setBodySize(Number(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                     />
                   </div>
                </div>
             </div>
          </div>
        </div>
        
        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <button 
            onClick={handleDownload}
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold shadow-lg flex items-center justify-center gap-2 hover:bg-black transition-colors"
          >
            <Download className="w-4 h-4" />
            下载封面
          </button>
        </div>
      </div>

      {/* --- Main Preview Area --- */}
      <div className="flex-1 bg-[#e5e7eb] flex items-center justify-center p-8 overflow-auto relative">
        <div className="absolute inset-0 pointer-events-none opacity-10" 
             style={{ backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
        </div>

        {/* The Canvas */}
        <div 
          ref={previewRef}
          className={`relative bg-white shadow-2xl overflow-hidden transition-all duration-300 ${fontClass}`}
          style={{
            width: `${selectedRatio.width}px`,
            height: `${selectedRatio.height}px`,
            ...bgStyle,
            color: textColor
          }}
        >
          {/* Background Overlay */}
          <div 
            className="absolute inset-0 pointer-events-none z-0" 
            style={{ backgroundColor: `rgba(0,0,0,${overlayOpacity / 100})` }}
          />

          {/* Layout Renderer */}
          {selectedStyle.layout === 'quote' && <QuoteLayout />}
          {selectedStyle.layout === 'modern' && <ModernLayout />}
          {selectedStyle.layout === 'pop' && <PopLayout />}
          
        </div>
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById("root")!);
root.render(<App />);