import React, { useState, useRef, useCallback, useEffect } from "react";
import axios from "axios";

/* ─── Google Fonts injection ─────────────────────────────────────────────── */
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Syne:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap";
document.head.appendChild(fontLink);

/* ─── Global CSS ─────────────────────────────────────────────────────────── */
const css = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg:       #0a0a0b;
    --bg2:      #111114;
    --bg3:      #17171c;
    --border:   #222228;
    --border2:  #2e2e38;
    --text:     #f0eff5;
    --muted:    #7a798a;
    --muted2:   #4a4958;
    --accent:   #e8ff47;
    --accent2:  #b8ff00;
    --red:      #ff4757;
    --green:    #2ed573;
    --blue:     #5352ed;
    --gold:     #ffd32a;
    --card-bg:  #13131a;
    --r:        10px;
    --r-sm:     6px;
    --shadow:   0 4px 32px rgba(0,0,0,0.5);
    --shadow-lg:0 16px 64px rgba(0,0,0,0.6);
  }

  html { scroll-behavior: smooth; }

  body {
    background: var(--bg);
    color: var(--text);
    font-family: 'Syne', sans-serif;
    font-size: 15px;
    line-height: 1.6;
    min-height: 100vh;
    overflow-x: hidden;
  }

  /* ── Scrollbar ── */
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: var(--bg); }
  ::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--muted2); }

  /* ── Noise texture overlay ── */
  .noise {
    position: fixed; inset: 0; pointer-events: none; z-index: 0; opacity: 0.03;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
    background-size: 200px 200px;
  }

  /* ── Glow blobs ── */
  .glow-1 {
    position: fixed; width: 600px; height: 600px; border-radius: 50%;
    background: radial-gradient(circle, rgba(232,255,71,0.04) 0%, transparent 70%);
    top: -200px; left: -200px; pointer-events: none; z-index: 0;
  }
  .glow-2 {
    position: fixed; width: 500px; height: 500px; border-radius: 50%;
    background: radial-gradient(circle, rgba(83,82,237,0.05) 0%, transparent 70%);
    bottom: -100px; right: -100px; pointer-events: none; z-index: 0;
  }

  /* ── Layout ── */
  .app-shell { position: relative; z-index: 1; min-height: 100vh; display: flex; flex-direction: column; }

  /* ── NAV ─────────────────────────────────────────────────────────────── */
  .nav {
    position: sticky; top: 0; z-index: 100;
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 40px; height: 64px;
    background: rgba(10,10,11,0.85);
    backdrop-filter: blur(20px);
    border-bottom: 1px solid var(--border);
  }
  .nav-brand {
    display: flex; align-items: center; gap: 10px;
    font-family: 'Playfair Display', serif;
    font-size: 1.3rem; font-weight: 700;
    letter-spacing: -0.02em; color: var(--text);
    text-decoration: none; cursor: pointer;
  }
  .nav-logo {
    width: 32px; height: 32px; border-radius: 8px;
    background: var(--accent); display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }
  .nav-logo svg { display: block; }
  .nav-badge {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.6rem; font-weight: 500;
    background: var(--border); color: var(--muted);
    padding: 2px 7px; border-radius: 20px;
    letter-spacing: 0.05em; text-transform: uppercase;
    margin-top: 2px;
  }
  .nav-tabs {
    display: flex; align-items: center; gap: 4px;
  }
  .nav-tab {
    display: flex; align-items: center; gap: 6px;
    padding: 7px 16px; border-radius: var(--r-sm);
    font-size: 0.82rem; font-weight: 600; cursor: pointer;
    color: var(--muted); background: transparent; border: none;
    transition: all 0.18s; letter-spacing: 0.01em;
    position: relative; white-space: nowrap;
  }
  .nav-tab:hover { color: var(--text); background: var(--bg3); }
  .nav-tab.active { color: var(--bg); background: var(--accent); }
  .nav-tab .tab-dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--red); flex-shrink: 0;
    animation: pulse-dot 1.5s ease-in-out infinite;
    display: none;
  }
  .nav-tab.has-data .tab-dot { display: block; }
  @keyframes pulse-dot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.8)} }
  .nav-right { display: flex; align-items: center; gap: 12px; }
  .nav-powered {
    font-size: 0.72rem; color: var(--muted2);
    font-family: 'JetBrains Mono', monospace;
    letter-spacing: 0.04em;
  }

  /* ── PAGE CONTAINER ── */
  .page { flex: 1; }

  /* ── HERO PAGE ───────────────────────────────────────────────────────── */
  .hero-page {
    min-height: calc(100vh - 64px);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 80px 24px 60px;
    text-align: center; position: relative;
  }
  .hero-eyebrow {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.72rem; font-weight: 500; letter-spacing: 0.12em;
    text-transform: uppercase; color: var(--accent);
    background: rgba(232,255,71,0.08); border: 1px solid rgba(232,255,71,0.2);
    padding: 5px 14px; border-radius: 20px; margin-bottom: 36px;
    display: inline-block;
  }
  .hero-title {
    font-family: 'Playfair Display', serif;
    font-size: clamp(3rem, 8vw, 6.5rem);
    font-weight: 900; line-height: 1.0;
    letter-spacing: -0.03em;
    margin-bottom: 28px; max-width: 820px;
  }
  .hero-title em { font-style: italic; color: var(--accent); }
  .hero-title .line2 { color: var(--muted); }
  .hero-sub {
    font-size: 1.05rem; color: var(--muted); max-width: 560px;
    line-height: 1.7; margin-bottom: 56px; font-weight: 400;
  }

  /* ── INPUT CARD ── */
  .input-card {
    width: 100%; max-width: 680px;
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 16px; padding: 32px;
    box-shadow: var(--shadow-lg);
    margin-bottom: 40px;
    animation: fadeUp 0.5s ease both;
  }
  @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }

  .field-label {
    font-size: 0.72rem; font-weight: 700; letter-spacing: 0.1em;
    text-transform: uppercase; color: var(--muted); margin-bottom: 10px;
    display: block;
  }
  .topic-wrap {
    display: flex; gap: 10px; margin-bottom: 20px;
  }
  .topic-input {
    flex: 1; padding: 14px 18px;
    background: var(--bg3); border: 1.5px solid var(--border);
    border-radius: var(--r); color: var(--text);
    font-family: 'Syne', sans-serif; font-size: 0.95rem; font-weight: 500;
    transition: border-color 0.18s, box-shadow 0.18s; outline: none;
  }
  .topic-input::placeholder { color: var(--muted2); }
  .topic-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(232,255,71,0.1); }
  .topic-input:disabled { opacity: 0.5; cursor: not-allowed; }

  .divider { height: 1px; background: var(--border); margin: 20px 0; }

  .depth-label {
    font-size: 0.72rem; font-weight: 700; letter-spacing: 0.1em;
    text-transform: uppercase; color: var(--muted); margin-bottom: 10px;
    display: block;
  }
  .depth-row { display: flex; gap: 8px; margin-bottom: 24px; flex-wrap: wrap; }
  .depth-btn {
    flex: 1; min-width: 120px; padding: 10px 14px;
    background: var(--bg3); border: 1.5px solid var(--border);
    border-radius: var(--r-sm); color: var(--muted);
    font-family: 'Syne', sans-serif; font-size: 0.8rem; font-weight: 600;
    cursor: pointer; transition: all 0.15s; text-align: center;
  }
  .depth-btn:hover { border-color: var(--border2); color: var(--text); }
  .depth-btn.active { border-color: var(--accent); color: var(--accent); background: rgba(232,255,71,0.06); }
  .depth-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .depth-count { font-size: 0.68rem; color: var(--muted2); display: block; margin-top: 2px; font-family: 'JetBrains Mono', monospace; }

  .gen-btn {
    width: 100%; padding: 16px;
    background: var(--accent); color: var(--bg);
    border: none; border-radius: var(--r);
    font-family: 'Syne', sans-serif; font-size: 1rem; font-weight: 800;
    cursor: pointer; transition: all 0.18s; letter-spacing: 0.01em;
    display: flex; align-items: center; justify-content: center; gap: 10px;
  }
  .gen-btn:hover:not(:disabled) { background: var(--accent2); transform: translateY(-1px); box-shadow: 0 8px 24px rgba(232,255,71,0.25); }
  .gen-btn:active:not(:disabled) { transform: translateY(0); }
  .gen-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

  .hint {
    font-size: 0.75rem; color: var(--muted2); margin-top: 16px; text-align: center;
    font-family: 'JetBrains Mono', monospace;
  }
  .hint a { color: var(--accent); text-decoration: none; }
  .hint a:hover { text-decoration: underline; }
  .hint code { background: var(--bg3); padding: 1px 5px; border-radius: 3px; font-size: 0.7rem; }

  .error-strip {
    display: flex; align-items: flex-start; gap: 10px;
    background: rgba(255,71,87,0.08); border: 1px solid rgba(255,71,87,0.25);
    border-radius: var(--r-sm); padding: 12px 14px;
    color: var(--red); font-size: 0.83rem; line-height: 1.5;
    margin-bottom: 16px;
  }

  /* ── SPINNER ── */
  .spinner {
    width: 18px; height: 18px;
    border: 2.5px solid rgba(0,0,0,0.2);
    border-top-color: var(--bg);
    border-radius: 50%; animation: spin 0.7s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── FEATURES GRID (hero bottom) ── */
  .features-row {
    display: flex; gap: 16px; max-width: 680px; width: 100%;
    flex-wrap: wrap; justify-content: center;
  }
  .feat-chip {
    display: flex; align-items: center; gap: 7px;
    font-size: 0.78rem; color: var(--muted); font-weight: 500;
  }
  .feat-chip svg { color: var(--accent); flex-shrink: 0; }

  /* ── INNER PAGES ─────────────────────────────────────────────────────── */
  .inner-page { min-height: calc(100vh - 64px); padding: 48px 40px; max-width: 1280px; margin: 0 auto; }
  .page-header { margin-bottom: 40px; }
  .page-title {
    font-family: 'Playfair Display', serif; font-size: 2.2rem; font-weight: 700;
    letter-spacing: -0.02em; margin-bottom: 8px;
  }
  .page-title em { font-style: italic; color: var(--accent); }
  .page-subtitle { color: var(--muted); font-size: 0.9rem; }

  /* ── EMPTY STATE ── */
  .empty-state {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    min-height: 400px; text-align: center; color: var(--muted);
  }
  .empty-icon {
    width: 72px; height: 72px; border-radius: 50%;
    background: var(--bg3); border: 1px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 20px; font-size: 1.8rem;
  }
  .empty-title { font-size: 1.1rem; font-weight: 700; color: var(--text); margin-bottom: 8px; }
  .empty-sub { font-size: 0.85rem; max-width: 320px; line-height: 1.6; }

  /* ── STATS ROW ── */
  .stats-row {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 12px; margin-bottom: 32px;
  }
  .stat-card {
    background: var(--card-bg); border: 1px solid var(--border);
    border-radius: var(--r); padding: 20px 24px;
    transition: border-color 0.18s;
  }
  .stat-card:hover { border-color: var(--border2); }
  .stat-value {
    font-family: 'Playfair Display', serif;
    font-size: 2rem; font-weight: 700; color: var(--accent);
    line-height: 1; margin-bottom: 6px;
  }
  .stat-label { font-size: 0.75rem; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }

  /* ── CURRICULUM PAGE ─────────────────────────────────────────────────── */
  .curriculum-grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 12px;
  }
  .concept-card {
    background: var(--card-bg); border: 1px solid var(--border);
    border-radius: var(--r); padding: 18px 20px;
    display: flex; gap: 14px; align-items: flex-start;
    transition: all 0.18s; cursor: default;
    animation: fadeUp 0.4s ease both;
  }
  .concept-card:hover { border-color: rgba(232,255,71,0.3); transform: translateY(-2px); }
  .concept-num {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.7rem; color: var(--accent); font-weight: 500;
    background: rgba(232,255,71,0.08); border: 1px solid rgba(232,255,71,0.2);
    padding: 4px 8px; border-radius: 4px; flex-shrink: 0; margin-top: 1px;
  }
  .concept-text { font-size: 0.9rem; font-weight: 600; line-height: 1.4; }
  .concept-meta { font-size: 0.75rem; color: var(--muted); margin-top: 4px; font-family: 'JetBrains Mono', monospace; }

  /* model tag */
  .model-tag {
    display: inline-flex; align-items: center; gap: 6px;
    background: var(--bg3); border: 1px solid var(--border);
    padding: 5px 12px; border-radius: 20px;
    font-family: 'JetBrains Mono', monospace; font-size: 0.72rem; color: var(--muted);
    margin-bottom: 24px;
  }
  .model-tag-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); }

  /* ── PLAYLIST PAGE ───────────────────────────────────────────────────── */
  .concept-group { margin-bottom: 40px; }
  .group-header {
    display: flex; align-items: center; gap: 14px;
    padding-bottom: 14px; margin-bottom: 16px;
    border-bottom: 1px solid var(--border);
  }
  .group-num {
    font-family: 'JetBrains Mono', monospace; font-size: 0.7rem;
    color: var(--bg); background: var(--accent);
    padding: 3px 8px; border-radius: 4px; font-weight: 700;
  }
  .group-title {
    font-size: 1rem; font-weight: 700; flex: 1;
  }
  .group-badge {
    font-size: 0.72rem; color: var(--muted);
    background: var(--bg3); border: 1px solid var(--border);
    padding: 3px 10px; border-radius: 20px;
    font-family: 'JetBrains Mono', monospace;
  }

  /* ── VIDEO CARD ── */
  .video-card {
    display: grid; grid-template-columns: 36px 200px 1fr auto;
    gap: 16px; align-items: center;
    background: var(--card-bg); border: 1px solid var(--border);
    border-radius: var(--r); padding: 14px 16px;
    transition: all 0.18s; margin-bottom: 8px;
    animation: fadeUp 0.3s ease both;
  }
  .video-card:hover { border-color: var(--border2); background: #15151d; transform: translateX(2px); }
  .vc-idx {
    font-family: 'JetBrains Mono', monospace; font-size: 0.7rem;
    color: var(--muted2); text-align: right;
  }
  .vc-thumb {
    position: relative; border-radius: 6px; overflow: hidden;
    aspect-ratio: 16/9; width: 200px; flex-shrink: 0; background: var(--bg3);
  }
  .vc-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .vc-play-overlay {
    position: absolute; inset: 0;
    background: rgba(0,0,0,0); display: flex;
    align-items: center; justify-content: center;
    transition: background 0.18s;
  }
  .video-card:hover .vc-play-overlay { background: rgba(0,0,0,0.4); }
  .vc-play-btn {
    width: 36px; height: 36px; border-radius: 50%; background: var(--accent);
    display: flex; align-items: center; justify-content: center;
    opacity: 0; transform: scale(0.8); transition: all 0.18s;
  }
  .video-card:hover .vc-play-btn { opacity: 1; transform: scale(1); }
  .vc-duration {
    position: absolute; bottom: 5px; right: 5px;
    background: rgba(0,0,0,0.82); color: white;
    font-family: 'JetBrains Mono', monospace; font-size: 0.65rem;
    padding: 2px 5px; border-radius: 3px;
  }
  .vc-body { min-width: 0; }
  .vc-title {
    font-size: 0.9rem; font-weight: 700; line-height: 1.35;
    margin-bottom: 8px; color: var(--text);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .vc-channel {
    font-size: 0.77rem; color: var(--muted); margin-bottom: 8px; font-weight: 500;
  }
  .vc-meta { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .vc-stat {
    display: flex; align-items: center; gap: 4px;
    font-family: 'JetBrains Mono', monospace; font-size: 0.72rem; color: var(--muted);
  }
  .vc-score {
    font-family: 'JetBrains Mono', monospace; font-size: 0.72rem;
    color: var(--gold); font-weight: 600;
    background: rgba(255,211,42,0.08); padding: 2px 7px; border-radius: 4px;
    border: 1px solid rgba(255,211,42,0.2);
  }

  /* Description toggle */
  .vc-desc-btn {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 0.72rem; color: var(--muted2); cursor: pointer;
    background: none; border: 1px solid var(--border);
    padding: 4px 10px; border-radius: 4px; margin-top: 8px;
    font-family: 'Syne', sans-serif; font-weight: 600;
    transition: all 0.15s;
  }
  .vc-desc-btn:hover { border-color: var(--border2); color: var(--muted); }
  .vc-desc {
    font-size: 0.8rem; color: var(--muted); line-height: 1.6;
    margin-top: 10px; padding: 12px 14px;
    background: var(--bg3); border-radius: var(--r-sm);
    border-left: 2px solid var(--accent);
    display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden;
    max-height: 120px;
  }
  .vc-desc.expanded { display: block; max-height: none; -webkit-line-clamp: unset; }

  .vc-actions { display: flex; flex-direction: column; gap: 6px; align-items: flex-end; }
  .watch-btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 9px 16px; border-radius: var(--r-sm);
    background: var(--accent); color: var(--bg);
    font-family: 'Syne', sans-serif; font-size: 0.78rem; font-weight: 800;
    text-decoration: none; transition: all 0.15s; white-space: nowrap;
  }
  .watch-btn:hover { background: var(--accent2); transform: scale(1.02); }

  /* ── SEARCH PAGE ─────────────────────────────────────────────────────── */
  .search-page-layout {
    display: grid; grid-template-columns: 280px 1fr; gap: 24px; align-items: start;
  }
  .concept-sidebar { position: sticky; top: 88px; }
  .sidebar-title {
    font-size: 0.7rem; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.1em; color: var(--muted); margin-bottom: 12px;
  }
  .csg-row {
    display: flex; align-items: center; gap: 10px;
    padding: 9px 12px; border-radius: var(--r-sm);
    border: 1px solid var(--border); background: var(--card-bg);
    margin-bottom: 6px; font-size: 0.8rem; transition: all 0.15s;
  }
  .csg-row.status-loading { border-color: rgba(232,255,71,0.3); }
  .csg-row.status-done { border-color: rgba(46,213,115,0.25); }
  .csg-row.status-error { border-color: rgba(255,71,87,0.25); }
  .csg-num { font-family: 'JetBrains Mono', monospace; font-size: 0.65rem; color: var(--muted2); width: 18px; text-align: right; }
  .csg-icon { font-size: 0.85rem; width: 16px; text-align: center; color: var(--muted2); }
  .csg-icon.spin { animation: spin 0.8s linear infinite; color: var(--accent); }
  .status-done .csg-icon { color: var(--green); }
  .status-error .csg-icon { color: var(--red); }
  .csg-text { flex: 1; font-size: 0.78rem; font-weight: 500; color: var(--text); }
  .csg-badge {
    font-family: 'JetBrains Mono', monospace; font-size: 0.65rem;
    padding: 2px 7px; border-radius: 3px;
  }
  .csg-badge.ok { background: rgba(46,213,115,0.1); color: var(--green); }
  .csg-badge.busy { background: rgba(232,255,71,0.1); color: var(--accent); }
  .csg-badge.fail { background: rgba(255,71,87,0.1); color: var(--red); }

  /* ── LOG PAGE ────────────────────────────────────────────────────────── */
  .log-terminal {
    background: #0d0d10; border: 1px solid var(--border);
    border-radius: var(--r); overflow: hidden; font-family: 'JetBrains Mono', monospace;
    box-shadow: var(--shadow);
  }
  .log-titlebar {
    display: flex; align-items: center; gap: 8px;
    padding: 10px 16px; background: var(--bg3);
    border-bottom: 1px solid var(--border);
  }
  .log-dot { width: 11px; height: 11px; border-radius: 50%; }
  .log-dot.red { background: #ff5f57; }
  .log-dot.yellow { background: #febc2e; }
  .log-dot.green { background: #28c840; }
  .log-title { font-size: 0.72rem; color: var(--muted2); margin-left: 4px; }
  .log-body {
    padding: 16px; min-height: 300px; max-height: 520px; overflow-y: auto;
    font-size: 0.78rem; line-height: 1.7;
  }
  .log-ok   { color: #2ed573; }
  .log-info { color: #a29fc0; }
  .log-warn { color: #ffd32a; }
  .log-err  { color: #ff4757; }
  .log-ts   { color: var(--muted2); margin-right: 8px; }
  .log-empty { color: var(--muted2); font-style: italic; }

  /* ── PIPELINE STRIP ── */
  .pipeline-strip {
    display: flex; align-items: center; gap: 0;
    background: var(--card-bg); border: 1px solid var(--border);
    border-radius: var(--r); padding: 16px 24px; margin-bottom: 28px;
    overflow-x: auto;
  }
  .pipe-step {
    display: flex; align-items: center; gap: 8px;
    font-size: 0.8rem; font-weight: 600; color: var(--muted2);
    white-space: nowrap; padding: 6px 14px; border-radius: var(--r-sm);
    transition: all 0.18s;
  }
  .pipe-step.done { color: var(--green); }
  .pipe-step.active { color: var(--accent); background: rgba(232,255,71,0.06); }
  .pipe-arrow { color: var(--border2); margin: 0 4px; font-size: 0.8rem; }
  .pipe-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; flex-shrink: 0; }
  .pipe-step.active .pipe-dot { animation: pulse-dot 1s ease-in-out infinite; }

  /* ── ACTION BAR ── */
  .action-bar {
    display: flex; gap: 10px; flex-wrap: wrap; margin-top: 24px;
    padding-top: 24px; border-top: 1px solid var(--border);
  }
  .action-btn {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 10px 18px; border-radius: var(--r-sm);
    background: var(--bg3); border: 1px solid var(--border);
    color: var(--text); font-family: 'Syne', sans-serif;
    font-size: 0.8rem; font-weight: 700; cursor: pointer;
    transition: all 0.15s;
  }
  .action-btn:hover { border-color: var(--border2); background: #1c1c26; }
  .action-btn.danger { color: var(--red); border-color: rgba(255,71,87,0.25); }
  .action-btn.danger:hover { background: rgba(255,71,87,0.08); }

  /* ── ABOUT PAGE ──────────────────────────────────────────────────────── */
  .about-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
  .about-card {
    background: var(--card-bg); border: 1px solid var(--border);
    border-radius: var(--r); padding: 28px;
  }
  .about-card-icon {
    width: 44px; height: 44px; border-radius: 10px;
    background: rgba(232,255,71,0.08); border: 1px solid rgba(232,255,71,0.2);
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 16px; font-size: 1.2rem;
  }
  .about-card-title { font-size: 1rem; font-weight: 700; margin-bottom: 8px; }
  .about-card-text { font-size: 0.85rem; color: var(--muted); line-height: 1.65; }
  .steps-list { display: flex; flex-direction: column; gap: 12px; }
  .step-item {
    display: flex; gap: 16px; align-items: flex-start;
    padding: 14px 18px; background: var(--bg3); border-radius: var(--r-sm);
    border: 1px solid var(--border);
  }
  .step-n {
    width: 28px; height: 28px; border-radius: 50%;
    background: var(--accent); color: var(--bg);
    display: flex; align-items: center; justify-content: center;
    font-size: 0.75rem; font-weight: 800; flex-shrink: 0;
  }
  .step-body { flex: 1; }
  .step-title { font-size: 0.88rem; font-weight: 700; margin-bottom: 3px; }
  .step-desc { font-size: 0.8rem; color: var(--muted); line-height: 1.5; }
  .key-setup {
    background: var(--card-bg); border: 1px solid var(--border);
    border-radius: var(--r); padding: 28px; margin-top: 24px;
  }
  .key-setup-title { font-size: 1.1rem; font-weight: 700; margin-bottom: 16px; }
  .key-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 14px; background: var(--bg3); border-radius: var(--r-sm);
    border: 1px solid var(--border); margin-bottom: 8px; gap: 12px;
  }
  .key-name { font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; color: var(--accent); }
  .key-desc { font-size: 0.8rem; color: var(--muted); }
  .key-link { font-size: 0.78rem; color: var(--muted2); text-decoration: none; border: 1px solid var(--border); padding: 4px 10px; border-radius: 4px; white-space: nowrap; font-family: 'JetBrains Mono', monospace; }
  .key-link:hover { color: var(--accent); border-color: rgba(232,255,71,0.3); }

  /* ── RESPONSIVE ── */
  @media (max-width: 900px) {
    .nav { padding: 0 20px; }
    .inner-page { padding: 32px 20px; }
    .video-card { grid-template-columns: 1fr; gap: 12px; }
    .vc-thumb { width: 100%; aspect-ratio: 16/9; }
    .vc-idx { display: none; }
    .vc-actions { flex-direction: row; }
    .search-page-layout { grid-template-columns: 1fr; }
    .about-grid { grid-template-columns: 1fr; }
    .concept-sidebar { position: static; }
  }
  @media (max-width: 600px) {
    .hero-title { font-size: 2.5rem; }
    .nav-powered { display: none; }
    .stats-row { grid-template-columns: 1fr 1fr; }
  }
`;

const styleEl = document.createElement("style");
styleEl.textContent = css;
document.head.appendChild(styleEl);

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function fmtNum(n) {
  if (!n || isNaN(n)) return "0";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000)     return (n / 1_000).toFixed(1) + "K";
  return String(n);
}
function isoToDur(iso) {
  if (!iso) return "";
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return "";
  const h = +m[1]||0, min = +m[2]||0, s = +m[3]||0;
  if (h>0) return `${h}:${String(min).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  return `${min}:${String(s).padStart(2,"0")}`;
}
function totalTime(pl) {
  let sec = 0;
  pl.forEach(v => { const m=(v.duration||"").match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/); if(m) sec+=(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0); });
  const h=Math.floor(sec/3600), mn=Math.floor((sec%3600)/60);
  return h>0 ? `${h}h ${mn}m` : `${mn}m`;
}

/* ─── Icons ──────────────────────────────────────────────────────────────── */
const Ic = {
  Logo: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0a0a0b" strokeWidth="2.5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>,
  Play: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="#0a0a0b"><path d="M8 5v14l11-7z"/></svg>,
  YT: () => <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>,
  Eye: () => <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>,
  Like: () => <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>,
  Clock: () => <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"/></svg>,
  Wand: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 4V2m0 14v-2M8 9H2m14 0h-2m-1.586-4.414L11 6m0 12-1.414-1.414M20.414 6 19 7.414M7 19l1.414-1.414"/><circle cx="15" cy="9" r="3"/></svg>,
  Copy: () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  Open: () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>,
  Reset: () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.95"/></svg>,
  ChevDown: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>,
  ChevUp: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15"/></svg>,
  Err: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  Info: () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>,
  Book: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>,
  List: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
  Search: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Terminal: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>,
  About: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>,
};

const DEPTHS = [
  { value:"auto",          label:"Auto",       count:"AI decides" },
  { value:"concise",       label:"Concise",    count:"6–8 concepts" },
  { value:"standard",      label:"Standard",   count:"8–11 concepts" },
  { value:"comprehensive", label:"Thorough",   count:"11–14 concepts" },
];

const PHASE_NAMES = ["Analyze", "YouTube Search", "Rank", "Complete"];

/* ─── VideoCard Component ────────────────────────────────────────────────── */
function VideoCard({ video, idx }) {
  const [showDesc, setShowDesc] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const dur = isoToDur(video.duration);

  return (
    <div className="video-card" style={{ animationDelay: `${idx * 0.035}s` }}>
      <div className="vc-idx">{String(idx + 1).padStart(2, "0")}</div>

      <div className="vc-thumb">
        {video.thumbnail
          ? <img src={video.thumbnail} alt="" loading="lazy" />
          : <div style={{ width:"100%", height:"100%", background:"var(--bg3)" }} />
        }
        <div className="vc-play-overlay">
          <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener noreferrer">
            <div className="vc-play-btn"><Ic.Play /></div>
          </a>
        </div>
        {dur && <div className="vc-duration">{dur}</div>}
      </div>

      <div className="vc-body">
        <div className="vc-title">{video.title}</div>
        <div className="vc-channel">{video.channel}</div>
        <div className="vc-meta">
          <span className="vc-stat"><Ic.Eye />{fmtNum(video.views)} views</span>
          <span className="vc-stat"><Ic.Like />{fmtNum(video.likes)}</span>
          {dur && <span className="vc-stat"><Ic.Clock />{dur}</span>}
          <span className="vc-score">★ {video.score.toFixed(1)}</span>
        </div>
        {video.description && (
          <>
            <button className="vc-desc-btn" onClick={() => setShowDesc(p => !p)}>
              {showDesc ? <Ic.ChevUp /> : <Ic.ChevDown />}
              {showDesc ? "Hide" : "Show"} description
            </button>
            {showDesc && (
              <div
                className={`vc-desc${descExpanded ? " expanded" : ""}`}
                onClick={() => setDescExpanded(p => !p)}
                title={descExpanded ? "Click to collapse" : "Click to expand"}
                style={{ cursor: "pointer" }}
              >
                {video.description}
              </div>
            )}
          </>
        )}
      </div>

      <div className="vc-actions">
        <a className="watch-btn" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener noreferrer">
          <Ic.YT /> Watch
        </a>
      </div>
    </div>
  );
}

/* ─── LogLine ────────────────────────────────────────────────────────────── */
function LogLine({ type, msg, ts }) {
  const cls = { ok:"log-ok", info:"log-info", warn:"log-warn", err:"log-err" }[type] || "log-info";
  const pfx = { ok:"✓ ", info:"· ", warn:"⚠ ", err:"✕ " }[type] || "· ";
  return (
    <div className={cls}>
      <span className="log-ts">{ts}</span>{pfx}{msg}
    </div>
  );
}

/* ─── SearchPage ─────────────────────────────────────────────────────────── */
function SearchPage({ concepts, statuses }) {
  if (!concepts.length) {
    return (
      <div className="inner-page">
        <div className="page-header">
          <h1 className="page-title">YouTube <em>Search</em></h1>
          <p className="page-subtitle">Live search progress across all curriculum concepts</p>
        </div>
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <div className="empty-title">No search in progress</div>
          <div className="empty-sub">Generate a course from the Home tab to see live YouTube search progress here.</div>
        </div>
      </div>
    );
  }

  const done = Object.values(statuses).filter(s => s.status === "done").length;
  const total = concepts.length;

  return (
    <div className="inner-page">
      <div className="page-header">
        <h1 className="page-title">YouTube <em>Search</em></h1>
        <p className="page-subtitle">{done === total ? `All ${total} concepts searched` : `Searching ${done} of ${total} concepts…`}</p>
      </div>
      <div className="search-page-layout">
        <div className="concept-sidebar">
          <div className="sidebar-title">Concepts</div>
          {concepts.map((c, i) => {
            const s = statuses[i] || { status: "pending" };
            const icon = { pending:"·", loading:"⟳", done:"✓", error:"✕" }[s.status];
            const iconCls = s.status === "loading" ? "csg-icon spin" : "csg-icon";
            let badgeClass = "";
            let badgeText = "";
            if (s.status === "done") { badgeClass = "ok"; badgeText = `${s.count} found`; }
            if (s.status === "loading") { badgeClass = "busy"; badgeText = "searching…"; }
            if (s.status === "error") { badgeClass = "fail"; badgeText = "error"; }
            return (
              <div key={i} className={`csg-row status-${s.status}`}>
                <span className="csg-num">{String(i+1).padStart(2,"0")}</span>
                <span className={iconCls}>{icon}</span>
                <span className="csg-text">{c}</span>
                {badgeText && <span className={`csg-badge ${badgeClass}`}>{badgeText}</span>}
              </div>
            );
          })}
        </div>
        <div>
          <div style={{ background:"var(--card-bg)", border:"1px solid var(--border)", borderRadius:"var(--r)", padding:"24px" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"16px" }}>
              <span style={{ fontWeight:700, fontSize:"0.9rem" }}>Progress</span>
              <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"0.8rem", color:"var(--accent)" }}>{done}/{total}</span>
            </div>
            <div style={{ background:"var(--bg3)", borderRadius:"4px", height:"6px", overflow:"hidden" }}>
              <div style={{ background:"var(--accent)", height:"100%", width:`${(done/total)*100}%`, transition:"width 0.4s ease", borderRadius:"4px" }} />
            </div>
            <div style={{ marginTop:"24px", display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"12px" }}>
              {[
                { label:"Completed", val:done, color:"var(--green)" },
                { label:"Pending", val:total-done-Object.values(statuses).filter(s=>s.status==="loading").length, color:"var(--muted)" },
                { label:"Searching", val:Object.values(statuses).filter(s=>s.status==="loading").length, color:"var(--accent)" },
              ].map(s => (
                <div key={s.label} style={{ textAlign:"center" }}>
                  <div style={{ fontFamily:"'Playfair Display',serif", fontSize:"1.8rem", fontWeight:700, color:s.color }}>{s.val}</div>
                  <div style={{ fontSize:"0.72rem", color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.08em" }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── LogPage ────────────────────────────────────────────────────────────── */
function LogPage({ logs, phase, loading }) {
  const ref = useRef(null);
  useEffect(() => { if(ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [logs]);

  return (
    <div className="inner-page">
      <div className="page-header">
        <h1 className="page-title">System <em>Log</em></h1>
        <p className="page-subtitle">Live pipeline execution trace — all events in real time</p>
      </div>
      {(loading || logs.length > 0) && (
        <div className="pipeline-strip">
          {PHASE_NAMES.map((name, i) => {
            const n = i + 1;
            const cls = `pipe-step${n < phase ? " done" : n === phase ? " active" : ""}`;
            return (
              <React.Fragment key={n}>
                {i > 0 && <span className="pipe-arrow">→</span>}
                <div className={cls}>
                  <span className="pipe-dot" />
                  {n < phase ? `✓ ${name}` : name}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}
      <div className="log-terminal">
        <div className="log-titlebar">
          <div className="log-dot red" /><div className="log-dot yellow" /><div className="log-dot green" />
          <span className="log-title">courseforge — pipeline log</span>
        </div>
        <div className="log-body" ref={ref}>
          {logs.length === 0
            ? <div className="log-empty">No logs yet. Generate a course from the Home tab.</div>
            : logs.map(l => <LogLine key={l.id} type={l.type} msg={l.msg} ts={l.ts} />)
          }
        </div>
      </div>
    </div>
  );
}

/* ─── CurriculumPage ─────────────────────────────────────────────────────── */
function CurriculumPage({ concepts, model, topic }) {
  if (!concepts.length) {
    return (
      <div className="inner-page">
        <div className="page-header">
          <h1 className="page-title">Curriculum <em>Overview</em></h1>
          <p className="page-subtitle">AI-designed learning path</p>
        </div>
        <div className="empty-state">
          <div className="empty-icon">📚</div>
          <div className="empty-title">No curriculum yet</div>
          <div className="empty-sub">Generate a course from the Home tab to see the AI-designed curriculum here.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="inner-page">
      <div className="page-header">
        <h1 className="page-title">Curriculum <em>Overview</em></h1>
        <p className="page-subtitle">AI-designed learning path for <strong>{topic}</strong></p>
      </div>
      {model && (
        <div className="model-tag">
          <span className="model-tag-dot" />
          Generated by {model}
        </div>
      )}
      <div className="curriculum-grid">
        {concepts.map((c, i) => (
          <div className="concept-card" key={i} style={{ animationDelay: `${i * 0.04}s` }}>
            <span className="concept-num">{String(i+1).padStart(2,"0")}</span>
            <div>
              <div className="concept-text">{c}</div>
              <div className="concept-meta">concept {i+1} of {concepts.length}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── PlaylistPage ───────────────────────────────────────────────────────── */
function PlaylistPage({ playlist, concepts, topic }) {
  if (!playlist.length) {
    return (
      <div className="inner-page">
        <div className="page-header">
          <h1 className="page-title">Full <em>Playlist</em></h1>
          <p className="page-subtitle">Curated YouTube videos ranked by quality</p>
        </div>
        <div className="empty-state">
          <div className="empty-icon">🎬</div>
          <div className="empty-title">No playlist yet</div>
          <div className="empty-sub">Generate a course from the Home tab to build your curated video playlist.</div>
        </div>
      </div>
    );
  }

  const uniqueChannels = new Set(playlist.map(v => v.channelId)).size;
  const grouped = concepts
    .map((concept, idx) => ({ concept, idx, videos: playlist.filter(v => v.conceptIdx === idx) }))
    .filter(g => g.videos.length > 0);

  let offset = 0;
  return (
    <div className="inner-page">
      <div className="page-header">
        <h1 className="page-title">Full <em>Playlist</em></h1>
        <p className="page-subtitle">Curated for <strong>{topic}</strong> — ranked by views &amp; likes, one video per channel</p>
      </div>

      <div className="stats-row" style={{ marginBottom: "32px" }}>
        {[
          { label:"Concepts",   val:concepts.length },
          { label:"Videos",     val:playlist.length },
          { label:"Channels",   val:uniqueChannels },
          { label:"Watch Time", val:totalTime(playlist) },
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-value">{s.val}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {grouped.map(g => {
        const start = offset;
        offset += g.videos.length;
        return (
          <div className="concept-group" key={g.idx}>
            <div className="group-header">
              <span className="group-num">{String(g.idx+1).padStart(2,"0")}</span>
              <span className="group-title">{g.concept}</span>
              <span className="group-badge">{g.videos.length} video{g.videos.length!==1?"s":""}</span>
            </div>
            {g.videos.map((v, i) => <VideoCard key={v.id} video={v} idx={start + i} />)}
          </div>
        );
      })}

      <div className="action-bar">
        <button className="action-btn"
          onClick={() => playlist.forEach(v => window.open(`https://www.youtube.com/watch?v=${v.id}`, "_blank"))}>
          <Ic.Open /> Open All in Tabs
        </button>
        <button className="action-btn"
          onClick={() => {
            let offset2 = 0;
            const lines = grouped.map(g => {
              const header = `## ${g.concept}`;
              const items = g.videos.map((v, i) =>
                `${offset2 + i + 1}. ${v.title}\n   ${fmtNum(v.views)} views | ${v.channel}\n   https://youtu.be/${v.id}`
              ).join("\n\n");
              offset2 += g.videos.length;
              return `${header}\n\n${items}`;
            });
            navigator.clipboard.writeText(`# ${topic} — CourseForge Playlist\n\n${lines.join("\n\n---\n\n")}`);
            alert("Copied to clipboard!");
          }}>
          <Ic.Copy /> Copy as Markdown
        </button>
      </div>
    </div>
  );
}

/* ─── AboutPage ──────────────────────────────────────────────────────────── */
function AboutPage() {
  return (
    <div className="inner-page">
      <div className="page-header">
        <h1 className="page-title">About <em>CourseForge</em></h1>
        <p className="page-subtitle">How it works and how to get started</p>
      </div>

      <div className="about-grid">
        <div className="about-card">
          <div className="about-card-icon">🧠</div>
          <div className="about-card-title">Groq-Powered Curriculum</div>
          <div className="about-card-text">CourseForge uses Groq's ultra-fast inference to design a complete learning curriculum for any topic — ordered from beginner to advanced, with search-optimized concept names. Falls back through multiple Llama models automatically.</div>
        </div>
        <div className="about-card">
          <div className="about-card-icon">🎥</div>
          <div className="about-card-title">YouTube Curation</div>
          <div className="about-card-text">For each concept, the YouTube Data API v3 finds tutorials. Each video is scored by a weighted formula (views × 0.65 + likes × 0.35) and deduplicated so every concept comes from a different channel.</div>
        </div>
        <div className="about-card">
          <div className="about-card-icon">⚡</div>
          <div className="about-card-title">Real-Time Pipeline</div>
          <div className="about-card-text">Watch the live search progress in the YouTube Search tab and the full execution trace in the Log tab. The pipeline runs Groq → YouTube → Rank → Build with live status updates throughout.</div>
        </div>
        <div className="about-card">
          <div className="about-card-icon">📋</div>
          <div className="about-card-title">Export &amp; Share</div>
          <div className="about-card-text">Copy the full playlist as a Markdown document with titles, channels, view counts, and direct YouTube links. Or open all videos in tabs for a binge session.</div>
        </div>
      </div>

      <div style={{ background:"var(--card-bg)", border:"1px solid var(--border)", borderRadius:"var(--r)", padding:"28px", marginBottom:"24px" }}>
        <div style={{ fontSize:"1.1rem", fontWeight:700, marginBottom:"20px" }}>How It Works</div>
        <div className="steps-list">
          {[
            { n:1, title:"Enter a topic", desc:"Type any subject — broad or narrow. CourseForge adapts depth automatically or you can set it manually." },
            { n:2, title:"Groq designs the curriculum", desc:"Llama 3.3 70B breaks the topic into ordered, YouTube-searchable concepts from beginner to advanced." },
            { n:3, title:"YouTube is searched per concept", desc:"Each concept is queried on YouTube Data API v3. Videos are fetched with statistics: views, likes, duration, description." },
            { n:4, title:"Videos are ranked & deduplicated", desc:"A weighted log score (views × 0.65 + likes × 0.35) ranks videos. Channel deduplication ensures variety." },
            { n:5, title:"Your course is ready", desc:"Browse by concept in the Playlist tab, export as Markdown, or open all videos at once." },
          ].map(s => (
            <div className="step-item" key={s.n}>
              <div className="step-n">{s.n}</div>
              <div className="step-body">
                <div className="step-title">{s.title}</div>
                <div className="step-desc">{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="key-setup">
        <div className="key-setup-title">API Keys Setup</div>
        <p style={{ fontSize:"0.85rem", color:"var(--muted)", marginBottom:"20px" }}>
          Add these two keys to <code style={{background:"var(--bg3)",padding:"2px 6px",borderRadius:"3px",fontFamily:"'JetBrains Mono',monospace",fontSize:"0.75rem"}}>backend/.env</code>:
        </p>
        {[
          { name:"GROQ_API_KEY", desc:"For AI curriculum design — free at Groq Console", link:"https://console.groq.com/keys", label:"Get free key →" },
          { name:"YOUTUBE_API_KEY", desc:"YouTube Data API v3 — free quota in Google Cloud", link:"https://console.cloud.google.com/apis/library/youtube.googleapis.com", label:"Enable API →" },
        ].map(k => (
          <div className="key-row" key={k.name}>
            <span className="key-name">{k.name}</span>
            <span className="key-desc">{k.desc}</span>
            <a className="key-link" href={k.link} target="_blank" rel="noreferrer">{k.label}</a>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Main App ───────────────────────────────────────────────────────────── */
export default function App() {
  const [activePage, setActivePage] = useState("home");
  const [topic,    setTopic]    = useState("");
  const [depth,    setDepth]    = useState("auto");
  const [loading,  setLoading]  = useState(false);
  const [phase,    setPhase]    = useState(0);
  const [logs,     setLogs]     = useState([]);
  const [concepts, setConcepts] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [playlist, setPlaylist] = useState([]);
  const [error,    setError]    = useState("");
  const [model,    setModel]    = useState("");

  const log = useCallback((msg, type="info") => {
    const ts = new Date().toLocaleTimeString("en", { hour12:false });
    setLogs(p => [...p, { msg, type, ts, id: Date.now() + Math.random() }]);
  }, []);

  const setStatus = useCallback((idx, status, count=null) => {
    setStatuses(p => ({ ...p, [idx]: { status, count } }));
  }, []);

  async function generate() {
    if (!topic.trim() || loading) return;
    setLoading(true); setError(""); setLogs([]);
    setConcepts([]); setStatuses({}); setPlaylist([]);
    setModel(""); setPhase(1);

    log(`Starting CourseForge for "${topic}" [depth: ${depth}]`);

    // Phase 1 — concepts
    let fetchedConcepts = [];
    try {
      log("Calling Groq to design curriculum…");
      const r = await axios.post("/api/concepts", { topic, depth });
      fetchedConcepts = r.data.concepts;
      setModel(r.data.model || "");
      setConcepts(fetchedConcepts);
      log(`${r.data.model} → ${fetchedConcepts.length} concepts designed`, "ok");
      fetchedConcepts.forEach((c, i) => log(`  ${String(i+1).padStart(2,"0")}  ${c}`));
      const init = {};
      fetchedConcepts.forEach((_, i) => { init[i] = { status:"pending", count:null }; });
      setStatuses(init);
    } catch(err) {
      const msg = err?.response?.data?.error || err.message;
      setError(msg); log(msg, "err"); setLoading(false); return;
    }

    // Phase 2 — YouTube search
    setPhase(2);
    log(`Searching YouTube for ${fetchedConcepts.length} concepts…`);
    const conceptResults = [];
    for (let i = 0; i < fetchedConcepts.length; i++) {
      const concept = fetchedConcepts[i];
      setStatus(i, "loading");
      try {
        const r = await axios.get("/api/search", { params: { query: concept } });
        const vids = r.data.videos || [];
        conceptResults.push({ concept, conceptIdx:i, videos:vids });
        setStatus(i, "done", vids.length);
        log(`  [${i+1}/${fetchedConcepts.length}] "${concept}" → ${vids.length} videos`, "ok");
      } catch(err) {
        const msg = err?.response?.data?.error || err.message;
        setStatus(i, "error");
        log(`  [${i+1}] ${msg}`, "err");
        setError(msg); setLoading(false); return;
      }
      await new Promise(r => setTimeout(r, 180));
    }

    // Phase 3 — Rank
    setPhase(3);
    log("Ranking by score, deduplicating channels…");
    try {
      const r = await axios.post("/api/playlist", { conceptResults });
      const built = r.data.playlist || [];
      const uniq = new Set(built.map(v => v.channelId)).size;
      log(`Playlist built: ${built.length} videos from ${uniq} unique channels`, "ok");
      setPhase(4);
      log("Course ready. Navigate to Playlist tab to view your course.", "ok");
      setPlaylist(built);
    } catch(err) {
      const msg = err?.response?.data?.error || err.message;
      setError(msg); log(msg, "err");
    }
    setLoading(false);
  }

  const hasResults = playlist.length > 0;
  const hasActivity = concepts.length > 0 || logs.length > 0;

  const NAV_TABS = [
    { id:"home",       label:"Home",       icon:<Ic.Wand />,     alwaysShow: true  },
    { id:"curriculum", label:"Curriculum", icon:<Ic.Book />,     alwaysShow: false },
    { id:"playlist",   label:"Playlist",   icon:<Ic.List />,     alwaysShow: false },
    { id:"search",     label:"YT Search",  icon:<Ic.Search />,   alwaysShow: false },
    { id:"log",        label:"Log",        icon:<Ic.Terminal />,  alwaysShow: false },
    { id:"about",      label:"About",      icon:<Ic.About />,    alwaysShow: true  },
  ];

  return (
    <div className="app-shell">
      <div className="noise" />
      <div className="glow-1" /><div className="glow-2" />

      {/* ── Nav ── */}
      <nav className="nav">
        <div className="nav-brand" onClick={() => setActivePage("home")}>
          <div className="nav-logo"><Ic.Logo /></div>
          CourseForge
          <span className="nav-badge">Beta</span>
        </div>

        <div className="nav-tabs">
          {NAV_TABS.map(tab => {
            if (!tab.alwaysShow && !hasActivity) return null;
            const isActive = activePage === tab.id;
            const hasData = (tab.id==="playlist" && hasResults)
              || (tab.id==="curriculum" && concepts.length>0)
              || (tab.id==="search" && concepts.length>0 && loading)
              || (tab.id==="log" && logs.length>0);
            return (
              <button key={tab.id}
                className={`nav-tab${isActive?" active":""}${hasData?" has-data":""}`}
                onClick={() => setActivePage(tab.id)}>
                {tab.icon}
                {tab.label}
                <span className="tab-dot" />
              </button>
            );
          })}
        </div>

        <div className="nav-right">
          <div className="nav-powered">Groq + YouTube</div>
        </div>
      </nav>

      {/* ── Pages ── */}
      <div className="page">

        {/* HOME */}
        {activePage === "home" && (
          <div className="hero-page">
            <div className="hero-eyebrow">AI Curriculum Generator</div>
            <h1 className="hero-title">
              Build a course on<br />
              <em>any topic</em>, <span className="line2">instantly.</span>
            </h1>
            <p className="hero-sub">
              Enter a topic — CourseForge designs a full curriculum with Groq AI,
              searches YouTube for the best tutorials per concept, and ranks them by
              engagement. Entirely free.
            </p>

            <div className="input-card">
              {error && (
                <div className="error-strip">
                  <Ic.Err /> {error}
                </div>
              )}

              <label className="field-label">Course Topic</label>
              <div className="topic-wrap">
                <input
                  className="topic-input"
                  type="text"
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && generate()}
                  placeholder="e.g. Machine Learning, React Hooks, Guitar, Personal Finance…"
                  disabled={loading}
                />
              </div>

              <div className="divider" />

              <label className="depth-label">Course Depth</label>
              <div className="depth-row">
                {DEPTHS.map(d => (
                  <button key={d.value}
                    className={`depth-btn${depth===d.value?" active":""}`}
                    onClick={() => !loading && setDepth(d.value)}
                    disabled={loading}>
                    {d.label}
                    <span className="depth-count">{d.count}</span>
                  </button>
                ))}
              </div>

              <button className="gen-btn" onClick={generate} disabled={loading || !topic.trim()}>
                {loading
                  ? <><div className="spinner" />Generating…</>
                  : <><Ic.Wand />Generate Course</>
                }
              </button>

              {loading && (
                <div style={{ marginTop:"16px", textAlign:"center" }}>
                  <button className="action-btn" style={{ width:"100%", justifyContent:"center" }}
                    onClick={() => setActivePage("log")}>
                    <Ic.Terminal /> View Live Log
                  </button>
                </div>
              )}

              {hasResults && !loading && (
                <div style={{ marginTop:"16px", display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px" }}>
                  <button className="action-btn" style={{ justifyContent:"center" }} onClick={() => setActivePage("curriculum")}>
                    <Ic.Book /> View Curriculum
                  </button>
                  <button className="action-btn" style={{ justifyContent:"center" }} onClick={() => setActivePage("playlist")}>
                    <Ic.List /> View Playlist
                  </button>
                </div>
              )}

              <p className="hint">
                Keys in <code>backend/.env</code> — Groq free at{" "}
                <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">console.groq.com</a>
              </p>
            </div>

            <div className="features-row">
              {[
                { icon: "🤖", text: "Groq Llama 3.3 70B" },
                { icon: "▶", text: "YouTube Data API v3" },
                { icon: "🎯", text: "Channel deduplication" },
                { icon: "📋", text: "Markdown export" },
                { icon: "💬", text: "Video descriptions" },
              ].map(f => (
                <div className="feat-chip" key={f.text}>
                  <span>{f.icon}</span> {f.text}
                </div>
              ))}
            </div>
          </div>
        )}

        {activePage === "curriculum" && <CurriculumPage concepts={concepts} model={model} topic={topic} />}
        {activePage === "playlist"   && <PlaylistPage playlist={playlist} concepts={concepts} topic={topic} />}
        {activePage === "search"     && <SearchPage concepts={concepts} statuses={statuses} />}
        {activePage === "log"        && <LogPage logs={logs} phase={phase} loading={loading} />}
        {activePage === "about"      && <AboutPage />}

      </div>
    </div>
  );
}