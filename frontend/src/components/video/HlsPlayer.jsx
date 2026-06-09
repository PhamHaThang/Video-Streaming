import { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import {
    Play, Pause,
    VolumeX, Volume1, Volume2,
    Maximize, Minimize,
    PictureInPicture2,
    Gauge,
    Settings2,
    FastForward, Rewind,
    AlertTriangle,
} from "lucide-react";

function formatTime(s) {
    if (!s || isNaN(s)) return "0:00";
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    return `${m}:${String(sec).padStart(2, "0")}`;
}

const VolumeIcon = ({ level }) => {
    if (level === 0) return <VolumeX className="w-full h-full" />;
    if (level < 0.5) return <Volume1 className="w-full h-full" />;
    return <Volume2 className="w-full h-full" />;
};

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export default function HlsPlayer({ src, title }) {
    const wrapRef = useRef(null);
    const videoRef = useRef(null);
    const hlsRef = useRef(null);
    const hideTimer = useRef(null);
    const progressRef = useRef(null);
    const volRef = useRef(null);

    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [buffered, setBuffered] = useState(0);
    const [volume, setVolume] = useState(1);
    const [muted, setMuted] = useState(true);  // start muted for autoplay policy
    const [fullscreen, setFullscreen] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [qualities, setQualities] = useState([]);
    const [currentQuality, setCurrentQuality] = useState(-1);
    const [showQuality, setShowQuality] = useState(false);
    const [showSpeed, setShowSpeed] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [showVolSlider, setShowVolSlider] = useState(false);
    const [bigIcon, setBigIcon] = useState(null);
    const [bigIconTrigger, setBigIconTrigger] = useState(0);
    const [pip, setPip] = useState(false);
    const [autoplayBlocked, setAutoplayBlocked] = useState(false);

    // HLS setup
    useEffect(() => {
        if (!src || !videoRef.current) return;
        const video = videoRef.current;
        setError(null);
        setLoading(true);
        setPlaying(false);
        setAutoplayBlocked(false);

        if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }

        const isHls = src.includes("m3u8");

        // Autoplay helper — muted first to satisfy browser policy
        const tryAutoplay = () => {
            video.muted = true;
            setMuted(true);
            video.play().then(() => {
                setAutoplayBlocked(false);
            }).catch(() => {
                setAutoplayBlocked(true);
                setPlaying(false);
            });
        };

        if (isHls && Hls.isSupported()) {
            const hls = new Hls({ enableWorker: true, backBufferLength: 90 });
            hlsRef.current = hls;
            hls.loadSource(src);
            hls.attachMedia(video);
            hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
                setLoading(false);
                const lvls = data.levels.map((l, i) => ({
                    id: i,
                    label: l.height ? `${l.height}p` : `Cấp ${i + 1}`,
                    bitrate: l.bitrate,
                }));
                setQualities(lvls.length > 1 ? [{ id: -1, label: "Tự động" }, ...lvls] : []);
                tryAutoplay();
            });
            hls.on(Hls.Events.ERROR, (_, d) => {
                if (d.fatal) { setError("Không thể tải video."); hls.destroy(); }
            });
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
            video.src = src;
            video.addEventListener("loadedmetadata", tryAutoplay, { once: true });
            setLoading(false);
        } else if (!isHls) {
            video.src = src;
            video.addEventListener("loadedmetadata", tryAutoplay, { once: true });
            setLoading(false);
        } else {
            setError("Trình duyệt không hỗ trợ HLS.");
        }

        return () => { if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; } };
    }, [src]);

    // Video events
    useEffect(() => {
        const v = videoRef.current;
        if (!v) return;
        const onPlay = () => setPlaying(true);
        const onPause = () => setPlaying(false);
        const onTime = () => {
            setCurrentTime(v.currentTime);
            if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
        };
        const onDuration = () => setDuration(v.duration);
        const onWaiting = () => setLoading(true);
        const onCanPlay = () => setLoading(false);
        const onEnded = () => setPlaying(false);
        const onPip = () => setPip(true);
        const onLeavePip = () => setPip(false);

        v.addEventListener("play", onPlay);
        v.addEventListener("pause", onPause);
        v.addEventListener("timeupdate", onTime);
        v.addEventListener("durationchange", onDuration);
        v.addEventListener("waiting", onWaiting);
        v.addEventListener("canplay", onCanPlay);
        v.addEventListener("ended", onEnded);
        v.addEventListener("enterpictureinpicture", onPip);
        v.addEventListener("leavepictureinpicture", onLeavePip);
        return () => {
            v.removeEventListener("play", onPlay);
            v.removeEventListener("pause", onPause);
            v.removeEventListener("timeupdate", onTime);
            v.removeEventListener("durationchange", onDuration);
            v.removeEventListener("waiting", onWaiting);
            v.removeEventListener("canplay", onCanPlay);
            v.removeEventListener("ended", onEnded);
            v.removeEventListener("enterpictureinpicture", onPip);
            v.removeEventListener("leavepictureinpicture", onLeavePip);
        };
    }, []);

    // Fullscreen listener
    useEffect(() => {
        const onChange = () => setFullscreen(!!document.fullscreenElement);
        document.addEventListener("fullscreenchange", onChange);
        return () => document.removeEventListener("fullscreenchange", onChange);
    }, []);

    // Auto-hide controls
    const resetHide = useCallback(() => {
        setShowControls(true);
        clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(() => {
            if (videoRef.current && !videoRef.current.paused) setShowControls(false);
        }, 3000);
    }, []);

    // Keyboard shortcuts
    useEffect(() => {
        const onKey = (e) => {
            if (!wrapRef.current?.contains(document.activeElement) && document.activeElement !== document.body) return;
            const v = videoRef.current;
            if (!v) return;
            switch (e.key) {
                case " ": case "k": e.preventDefault(); togglePlay(); break;
                case "ArrowRight": e.preventDefault(); v.currentTime = Math.min(v.currentTime + 10, v.duration); flashIcon("forward"); break;
                case "ArrowLeft": e.preventDefault(); v.currentTime = Math.max(v.currentTime - 10, 0); flashIcon("rewind"); break;
                case "ArrowUp": e.preventDefault(); setVolume(p => { const nv = Math.min(p + 0.1, 1); v.volume = nv; return nv; }); break;
                case "ArrowDown": e.preventDefault(); setVolume(p => { const nv = Math.max(p - 0.1, 0); v.volume = nv; return nv; }); break;
                case "m": e.preventDefault(); toggleMute(); break;
                case "f": e.preventDefault(); toggleFullscreen(); break;
                default: break;
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const flashIcon = (icon) => {
        setBigIcon(icon);
        setBigIconTrigger(prev => prev + 1);
        setTimeout(() => setBigIcon(null), 600);
    };

    const togglePlay = () => {
        const v = videoRef.current;
        if (!v) return;
        if (v.paused) { v.play(); flashIcon("play"); } else { v.pause(); flashIcon("pause"); }
        resetHide();
    };

    const toggleMute = () => {
        const v = videoRef.current;
        if (!v) return;
        v.muted = !v.muted;
        setMuted(v.muted);
    };

    const toggleFullscreen = async () => {
        if (!document.fullscreenElement) {
            await wrapRef.current?.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    };

    const togglePip = async () => {
        const v = videoRef.current;
        if (!v) return;
        if (document.pictureInPictureElement) await document.exitPictureInPicture();
        else await v.requestPictureInPicture();
    };

    const seekTo = (e) => {
        const rect = progressRef.current.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        if (videoRef.current) videoRef.current.currentTime = ratio * duration;
    };

    const changeVolume = (e) => {
        const rect = volRef.current.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        if (videoRef.current) { videoRef.current.volume = ratio; videoRef.current.muted = ratio === 0; }
        setVolume(ratio);
        setMuted(ratio === 0);
    };

    const setQuality = (id) => {
        if (hlsRef.current) hlsRef.current.currentLevel = id;
        setCurrentQuality(id);
        setShowQuality(false);
    };

    const setPlaySpeed = (s) => {
        if (videoRef.current) videoRef.current.playbackRate = s;
        setSpeed(s);
        setShowSpeed(false);
    };

    const progressPct = duration ? (currentTime / duration) * 100 : 0;
    const bufferedPct = duration ? (buffered / duration) * 100 : 0;
    const volPct = muted ? 0 : volume * 100;

    if (error) return (
        <div className="flex flex-col items-center justify-center bg-black text-white gap-3" style={{ aspectRatio: "16/9" }}>
            <AlertTriangle className="w-12 h-12 text-red-400" strokeWidth={1.5} />
            <p className="text-sm text-gray-300 text-center px-4">{error}</p>
        </div>
    );

    return (
        <div
            ref={wrapRef}
            tabIndex={0}
            className="relative bg-black select-none outline-none group"
            style={{ aspectRatio: "16/9", width: "100%" }}
            onMouseMove={resetHide}
            onMouseEnter={resetHide}
            onMouseLeave={() => { if (playing) setShowControls(false); setShowQuality(false); setShowSpeed(false); }}
            onClick={() => { setShowQuality(false); setShowSpeed(false); }}
        >
            {/* Video */}
            <video
                ref={videoRef}
                className="w-full h-full object-contain"
                playsInline
                title={title}
                onClick={togglePlay}
                style={{ cursor: showControls ? "default" : "none" }}
            />

            {/* Loading spinner */}
            {loading && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-14 h-14 border-4 border-white/20 border-t-[#E63946] rounded-full animate-spin" />
                </div>
            )}

            {/* Big flash icon */}
            {bigIcon && (
                <div
                    key={`${bigIcon}-${bigIconTrigger}`}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    style={{ animation: "hlsBigIcon 0.6s ease-out forwards" }}
                >
                    <div className="bg-black/40 rounded-full w-20 h-20 flex items-center justify-center backdrop-blur-sm text-white">
                        {bigIcon === "play" && <Play className="w-9 h-9 fill-current" />}
                        {bigIcon === "pause" && <Pause className="w-9 h-9 fill-current" />}
                        {bigIcon === "forward" && <FastForward className="w-9 h-9 fill-current" />}
                        {bigIcon === "rewind" && <Rewind className="w-9 h-9 fill-current" />}
                    </div>
                </div>
            )}

            {/* Gradient overlays */}
            <div
                className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
                style={{
                    opacity: showControls ? 1 : 0,
                    background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.3) 30%, transparent 60%, rgba(0,0,0,0.4) 100%)",
                }}
            />

            {/* Unmute banner — shows when autoplayed muted */}
            {muted && playing && (
                <div
                    className="absolute top-4 right-4 z-20 flex items-center gap-2 px-3 py-2 rounded-full cursor-pointer select-none"
                    style={{
                        background: "rgba(0,0,0,0.75)",
                        backdropFilter: "blur(8px)",
                        border: "1px solid rgba(255,255,255,0.2)",
                        animation: "fadeInDown 0.3s ease-out",
                    }}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (videoRef.current) {
                            videoRef.current.muted = false;
                            videoRef.current.volume = volume || 1;
                        }
                        setMuted(false);
                    }}
                >
                    <VolumeX className="w-4 h-4 text-white" />
                    <span className="text-white text-sm font-medium">Nhấn để bật tiếng</span>
                </div>
            )}

            {/* Top bar — title */}
            <div
                className="absolute top-0 left-0 right-0 px-4 pt-4 pb-2 transition-all duration-300"
                style={{ opacity: showControls ? 1 : 0, transform: showControls ? "translateY(0)" : "translateY(-8px)", pointerEvents: showControls ? "auto" : "none" }}
            >
                <p className="text-white text-base font-semibold truncate drop-shadow-lg">{title}</p>
            </div>

            {/* Controls bar */}
            <div
                className="absolute bottom-0 left-0 right-0 px-3 pb-3 pt-8 transition-all duration-300"
                style={{ opacity: showControls ? 1 : 0, transform: showControls ? "translateY(0)" : "translateY(8px)", pointerEvents: showControls ? "auto" : "none" }}
            >
                {/* Progress bar */}
                <div
                    ref={progressRef}
                    className="relative h-1 rounded-full mb-3 cursor-pointer group/prog"
                    style={{ background: "rgba(255,255,255,0.25)" }}
                    onClick={(e) => { e.stopPropagation(); seekTo(e); }}
                >
                    {/* Buffered */}
                    <div className="absolute inset-y-0 left-0 rounded-full transition-all" style={{ width: `${bufferedPct}%`, background: "rgba(255,255,255,0.35)" }} />
                    {/* Played */}
                    <div
                        className="absolute inset-y-0 left-0 rounded-full transition-all"
                        style={{ width: `${progressPct}%`, background: "#E63946" }}
                    />
                    {/* Thumb */}
                    <div
                        className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-lg opacity-0 group-hover/prog:opacity-100 transition-opacity"
                        style={{ left: `${progressPct}%`, transform: "translate(-50%,-50%)" }}
                    />
                    {/* Hover expand */}
                    <div className="absolute inset-0 -top-2 -bottom-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); seekTo(e); }} />
                </div>

                {/* Buttons row */}
                <div className="flex items-center gap-2">
                    {/* Play/Pause */}
                    <button
                        onClick={(e) => { e.stopPropagation(); togglePlay(); }}
                        className="w-8 h-8 text-white hover:text-[#E63946] transition-colors flex-shrink-0"
                        title={playing ? "Tạm dừng (K)" : "Phát (K)"}
                    >
                        {playing ? <Pause className="w-full h-full fill-current" /> : <Play className="w-full h-full fill-current" />}
                    </button>

                    {/* Volume */}
                    <div
                        className="flex items-center gap-1.5 relative"
                        onMouseEnter={() => setShowVolSlider(true)}
                        onMouseLeave={() => setShowVolSlider(false)}
                    >
                        <button onClick={(e) => { e.stopPropagation(); toggleMute(); }} className="w-6 h-6 text-white hover:text-[#E63946] transition-colors flex-shrink-0" title="Tắt tiếng (M)">
                            <VolumeIcon level={muted ? 0 : volume} />
                        </button>
                        <div
                            className="overflow-hidden transition-all duration-200"
                            style={{ width: showVolSlider ? "72px" : "0px", opacity: showVolSlider ? 1 : 0 }}
                        >
                            <div
                                ref={volRef}
                                className="relative h-1 rounded-full cursor-pointer"
                                style={{ background: "rgba(255,255,255,0.3)", width: "72px" }}
                                onClick={(e) => { e.stopPropagation(); changeVolume(e); }}
                            >
                                <div className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${volPct}%` }} />
                            </div>
                        </div>
                    </div>

                    {/* Time */}
                    <span className="text-white text-sm font-mono tabular-nums ml-1 flex-shrink-0">
                        {formatTime(currentTime)} / {formatTime(duration)}
                    </span>

                    <div className="flex-1" />

                    {/* Speed */}
                    <div className="relative" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => { setShowSpeed(p => !p); setShowQuality(false); }}
                            className="flex items-center gap-1 text-white hover:text-[#E63946] transition-colors text-sm font-bold px-1.5 py-1 rounded"
                            title="Tốc độ"
                        >
                            <Gauge className="w-4 h-4" />
                            <span>{speed}x</span>
                        </button>
                        {showSpeed && (
                            <div className="absolute bottom-full right-0 mb-2 bg-black/90 backdrop-blur-md rounded-xl overflow-hidden shadow-2xl border border-white/10 min-w-[100px]">
                                {SPEEDS.map(s => (
                                    <button
                                        key={s}
                                        onClick={() => setPlaySpeed(s)}
                                        className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-white/10 ${speed === s ? "text-[#E63946] font-bold" : "text-white"}`}
                                    >
                                        {s === 1 ? "Bình thường" : `${s}x`}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Quality */}
                    {qualities.length > 0 && (
                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                            <button
                                onClick={() => { setShowQuality(p => !p); setShowSpeed(false); }}
                                className="flex items-center gap-1 text-white hover:text-[#E63946] transition-colors text-sm px-1.5 py-1 rounded"
                                title="Chất lượng"
                            >
                                <Settings2 className="w-4 h-4" />
                                <span className="font-bold">{qualities.find(q => q.id === currentQuality)?.label ?? "Tự động"}</span>
                            </button>
                            {showQuality && (
                                <div className="absolute bottom-full right-0 mb-2 bg-black/90 backdrop-blur-md rounded-xl overflow-hidden shadow-2xl border border-white/10 min-w-[110px]">
                                    {qualities.map(q => (
                                        <button
                                            key={q.id}
                                            onClick={() => setQuality(q.id)}
                                            className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-white/10 ${currentQuality === q.id ? "text-[#E63946] font-bold" : "text-white"}`}
                                        >
                                            {q.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* PiP */}
                    {document.pictureInPictureEnabled && (
                        <button onClick={(e) => { e.stopPropagation(); togglePip(); }} className={`w-5 h-5 transition-colors ${pip ? "text-[#E63946]" : "text-white hover:text-[#E63946]"}`} title="Picture in Picture">
                            <PictureInPicture2 className="w-full h-full" />
                        </button>
                    )}

                    {/* Fullscreen */}
                    <button onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }} className="w-6 h-6 text-white hover:text-[#E63946] transition-colors" title="Toàn màn hình (F)">
                        {fullscreen ? <Minimize className="w-full h-full" /> : <Maximize className="w-full h-full" />}
                    </button>
                </div>
            </div>

            {/* Center play button when paused & controls hidden */}
            {!playing && !loading && !showControls && (
                <div className="absolute inset-0 flex items-center justify-center cursor-pointer" onClick={togglePlay}>
                    <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center border border-white/20">
                        <Play className="w-7 h-7 text-white ml-1 fill-current" />
                    </div>
                </div>
            )}

            <style>{`
                @keyframes hlsBigIcon {
                    0% { opacity: 1; transform: scale(1); }
                    100% { opacity: 0; transform: scale(1.6); }
                }
                @keyframes fadeInDown {
                    0% { opacity: 0; transform: translateY(-8px); }
                    100% { opacity: 1; transform: translateY(0); }
                }
                video::cue {
                    font-size: 1.2rem !important;
                    background-color: rgba(0, 0, 0, 0.75) !important;
                    color: #ffffff !important;
                    font-family: 'Inter', system-ui, -apple-system, sans-serif !important;
                    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9) !important;
                    letter-spacing: 0.5px !important;
                    -webkit-font-smoothing: antialiased !important;
                }
            `}</style>
        </div>
    );
}
