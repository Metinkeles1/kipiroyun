// Kar Rallisi'nin kapağını ve paylaşım görselini çizer: node scripts/build-rally-cover.mts
import { saveCover } from "./cover.mts";

const NAVY = "#23285c";
const line = `stroke="${NAVY}" stroke-linejoin="round" stroke-linecap="round"`;

/** Karlı çam; (0, 0) gövdenin dibidir. */
const pine = `<path d="M-1.500 0V-5H1.500V0Z" fill="#6b4a30"/>${[[11, -4, -16], [9, -11, -23], [6.5, -18, -30]].map(([w, y, top]) => `<path d="M${-w} ${y}L0 ${top}L${w} ${y}Q0 ${y + 3} ${-w} ${y}Z" fill="#1f6b52" ${line} stroke-width="1.400"/><path d="M${-w * 0.55} ${y - (y - top) * 0.42}L0 ${top}L${w * 0.55} ${y - (y - top) * 0.42}Q${w * 0.25} ${y - (y - top) * 0.25} 0 ${y - (y - top) * 0.45}Q${-w * 0.25} ${y - (y - top) * 0.25} ${-w * 0.55} ${y - (y - top) * 0.42}Z" fill="#fff"/>`).join("")}`;

/** Yan kayan arabanın arkadan görünüşü */
const car = `<g ${line} stroke-width="2">
<rect x="-23" y="6" width="10" height="15" rx="3" fill="#23262f"/><rect x="13" y="6" width="10" height="15" rx="3" fill="#23262f"/>
<path d="M-15 -8L-11 -21Q-10 -23 -8 -23H8Q10 -23 11 -21L15 -8Z" fill="#8fc4f0"/><path d="M-11.500 -20Q-10 -24.500 -7 -24.500H7Q10 -24.500 11.500 -20Z" fill="#e2262b"/>
<path d="M-23 -3Q-23 -9 -17 -9H17Q23 -9 23 -3V9Q23 13 19 13H-19Q-23 13 -23 9Z" fill="#e2262b"/>
<path d="M-6.500 -9H-2V4H-6.500ZM2 -9H6.500V4H2Z" fill="#fff" stroke="none"/><path d="M-6.500 -24H-2.500V-21H-6.500ZM2.500 -24H6.500V-21H2.500Z" fill="#fff" stroke="none"/>
<path d="M-24 -17H24V-12.500H-24Z" fill="#e2262b"/><path d="M-12 -12.500V-9M12 -12.500V-9"/>
<rect x="-21" y="-5" width="11" height="6" rx="2" fill="#ffd33d"/><rect x="10" y="-5" width="11" height="6" rx="2" fill="#ffd33d"/>
<rect x="-7" y="4" width="14" height="5.500" rx="1" fill="#fff"/><path d="M-21 11H21V15Q21 16.500 19 16.500H-19Q-21 16.500 -21 15Z" fill="#3a3f52"/></g>`;
const cloud = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${line} stroke-width="1.600"/>`;
const spray = `${[[-29, 17, 7], [-38, 13, 5], [-35, 22, 6], [30, 19, 6], [38, 15, 4.5]].map(([x, y, r]) => cloud(x, y, r)).join("")}${[[-29, 17, 6], [-35, 21, 5], [30, 19, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join("")}`;

await saveCover("kar-rallisi", (width, height) => {
  const wide = width > 96;
  const x = width / 2;
  const peaks = Array.from({ length: Math.ceil(width / 34) + 1 }, (_, i) => {
    const [at, top] = [i * 34 - 6, i % 2 ? 14 : 21];
    return `<path d="M${at - 25} 48L${at} ${top}L${at + 25} 48Z" fill="#7fa4dc"/><path d="M${at - 8} ${top + 9}L${at} ${top}L${at + 8} ${top + 9}L${at + 3} ${top + 7}L${at} ${top + 11}L${at - 4} ${top + 7}Z" fill="#fff"/>`;
  }).join("");
  const trees = [[-41, 56, 0.85], [41, 55, 0.8], [-31, 50, 0.5], [30, 49, 0.48], ...(wide ? [[-62, 61, 1.1], [63, 60, 1.05], [-78, 53, 0.75], [80, 53, 0.8]] : [])].map(([dx, y, s]) => `<g transform="translate(${x + dx} ${y}) scale(${s})">${pine}</g>`).join("");
  const flakes = Array.from({ length: Math.round(width / 6) }, (_, i) => `<circle cx="${((i * 37.7) % width).toFixed(1)}" cy="${((i * 23.3) % 60 + 3).toFixed(1)}" r="${0.8 + (i % 3) * 0.4}" fill="#fff"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#3f93e0"/><rect y="26" width="${width}" height="26" fill="#9bd0f7"/><circle cx="${x + (wide ? 44 : 27)}" cy="15" r="8" fill="#ffd33d"/>${peaks}<path d="M0 47Q${x * 0.5} 41 ${x} 46T${width} 45V96H0Z" fill="#eef5ff"/><path d="M${x - 5} 46Q${x - 12} 60 ${x - 44} 96H${x + 44}Q${x + 14} 62 ${x + 5} 46Z" fill="#bcd6f2"/><path d="M${x - 2} 48Q${x - 6} 64 ${x - 22} 96M${x + 2} 48Q${x + 8} 66 ${x + 24} 96" fill="none" stroke="#8fb2dc" stroke-width="2.400"/>${trees}${flakes}<g transform="translate(${x} ${wide ? 63 : 67}) rotate(-7) scale(${wide ? 1.12 : 1.05})"><ellipse cy="20" rx="26" ry="4" fill="#5f86c0" opacity=".5"/>${spray}${car}</g></svg>`;
});
