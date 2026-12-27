"use client";

import { PaintBoard } from "./PaintBoard";
import { pictures } from "./pictures";

export default function Game() {
  return <PaintBoard slug="boyama" album={pictures} />;
}
