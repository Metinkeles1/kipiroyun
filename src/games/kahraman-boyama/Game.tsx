"use client";

import { PaintBoard } from "../boyama/PaintBoard";
import { album } from "./album";

export default function Game() {
  return <PaintBoard slug="kahraman-boyama" album={album} />;
}
