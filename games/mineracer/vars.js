// Mineracer keeps results on its server, so both triggers read its API.
//
// POST /daily/submit saves the official run. It's sent twice: when the board
// opens, with only {"status": "playing", "uid", "name"}, and when it ends:
//   request  {"status": "won", "timeMs": 63250, "cells": 216, "boomIdx": -1, ...}
//   response {"ok": true, "rank": 22, "total": 142, "percentile": 85,
//             "status": "won", "timeMs": 63250, "streak": 1, ...}
// - status: "won" or "lost" (hit a mine). Quitting leaves it at "playing".
// - cells: safe cells opened, the free opening included
// - replayId: its replay, public at /replay/<id>; null if the upload failed
// - timeline: every click as {"t": ms, "i": cell, "e": 0 open, 1 flag, 6 chord, ...}
// - percentile: share of today's players beaten so far
// Practice runs post here too, but with a "date" the official run doesn't have.
//
// GET /daily/summary is today's puzzle and the player's result on it:
//   {"date": "2026-12-21", "dailyNumber": 188,
//    "board": {"rows": 16, "cols": 16, "mines": 40, ...},
//    "myResult": {"status": "won", "timeMs": 63250, ...},   // null if unplayed
//    "me": {"rank": 22, "total": 142, "percentile": 85, ...}, ...}
const isSubmit = req?.method === "POST";
const summary = isSubmit ? null : res?.json;

// {status, timeMs} of the official run, and where it placed.
const run = isSubmit
  ? (res?.json?.ok && !req.json?.date ? req.json : null)
  : summary?.myResult;
const place = isSubmit ? res?.json : summary?.me;

// The submit doesn't say which day or board it's for. The game notes the day
// in localStorage as the board opens, and holds the board in `dailyCfg`.
const day = isSubmit ? ls("minerace_daily_card")?.date : summary?.date;
const board = isSubmit ? (typeof dailyCfg === "undefined" ? null : dailyCfg) : summary?.board;
const safeCells = board?.mines ? board.rows * board.cols - board.mines : null;

const finished = !!day
  && (run?.status === "won" || run?.status === "lost")
  && typeof run.timeMs === "number";

// 63250 -> "1:03.250", as the game shows it.
const clock = ms => {
  const secs = Math.floor(ms / 1000);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}.${String(Math.floor(ms % 1000)).padStart(3, "0")}`;
};

// The click stats on the game's result screen, from its own analyzeRun() with
// the arguments its _runStatsHtml() passes. Only right after a run, while the
// page still holds the board; null otherwise, or if that code ever changes,
// so the result still saves without them. For the run above:
//   {"revealClicks": 5, "chordClicks": 48, "rightClicks": 36,
//    "totalActions": 89, "partialEfficiencyPct": 61.8, ...}
const clickStats = () => {
  if (!isSubmit) return null;
  try {
    return window.MineracerRunStats.analyzeRun({
      makeBoard: _finishedBoardFactory(),
      timeline: run.timeline,
      cursors: [{
        cursor: cursorTrack,
        touch: document.documentElement.classList.contains("touch-device"),
      }],
      timeMs: run.timeMs,
      rows: board.rows, cols: board.cols, mines: board.mines,
    });
  } catch {
    return null;
  }
};
