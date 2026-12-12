# NCTB Interactive Bangla STEM — Design & Authoring Guide

Use this guide whenever building or upgrading any chapter across **Classes 5–10 (Chemistry, Physics, Math, General Science)**.

## 1. Typography Pairing (Eye Comfort + Playful Design)
- **Body reading text** (`body`, `p`, quiz options, explanations, flip cards): `Noto Sans Bengali` (`line-height: 1.78`, `17px`).
- **Headings, buttons, pills, badges**: `Hind Siliguri` (bold, crisp modern UI).
- **Chemical formulas, math symbols & SVG diagrams**: `Fredoka` + `Noto Sans Bengali`.
- **Numerals**: Use **Bangla digits** (`১, ২, ৩`) in UI counters, progress, and Bangla prose; standard ASCII inside formulas (`Al₂O₃`, `Fe³⁺`).

## 2. The "Living Motion" Rule (`src/motion.js`)
Never snap abruptly from State A to State B. Tell a **3-beat visual story**:
1. **Invite**: Subtle pulsing glow or dashed guide arc (`.glow`, `.flow-dash`).
2. **React**: Real-time drag magnetism, curved flight (`M.flyArc`), sparkle trails (`M.spark`, `M.burst`), rising gas/bubbles (`M.rise`), or elastic spring pop (`M.pulse`).
3. **Choreographed Reveal**: Use `M.choreo()` to stagger Action → Transformation → Consequence → Celebration, with dynamic label updates and an optional `🐢 ধীরগতিতে` (slow-motion) toggle for complex mechanisms.

## 3. Zero-Overlap SVG Banding
Reserve clean horizontal bands in every interactive SVG (`viewBox` height ≥ 220–295):
- **Top band**: Celebration banner / status pill (at least 35px clear above graphics)
- **Upper-mid band**: Floating badges (`ক্যাটায়ন +`, temperatures, force tags)
- **Center stage**: Main interactive lab
- **Bottom band**: Dynamic live captions (always update text when state changes!)

## 4. 5-Part Pedagogical Arc (Every Lesson)
1. **কৌতূহল (Hook / Prediction)**: Invite the student to predict before tapping.
2. **হাতে-কলমে আবিষ্কার (Interactive Lab)**: Drag, slice, heat, build, or balance.
3. **ছোট নিয়ম ও কৌশল (Rule / Mnemonic)**: Crisp takeaway + Pocket Basics Card (`🧪 ভিত্তি কার্ড`).
4. **মজবুত অনুশীলন (Active Drill + Smart Quiz)**: Real scaffolding hints on wrong attempts (never spoil the answer!), streaks, and missed-question retry.
5. **এবার তুমি শিক্ষক 👩‍🏫 (Feynman Teach-Back + Exam Bridge)**: Connect directly to NCTB MCQs & CQs.

## 5. Scaling to Classes 5–10 (Future Platform Structure)
When expanding into a multi-class/multi-subject app:
- Namespace progress keys as `nctb:c<class>:<subject>:ch<nn>:l<nn>` (keeping `chem10:` migration fallback).
- Share `core/` (`design.css`, `motion.js`, `engine.js`, `progress.js`) across `class05`–`class10`, with a PWA manifest + Service Worker for 100% offline Android/iOS study.
