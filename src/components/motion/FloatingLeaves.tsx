"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./leaves.css";

const LEAF_SVG_TEMPLATE = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="675 688 900 873">
    <path fill="${color}" d="M 1559.539062 698.144531 C 1533.050781 716.425781 1491.136719 735.375 1441.511719 751.476562 C 1394.738281 766.738281 1368.753906 773.28125 1240.167969 802.800781 C 1124.824219 829.300781 1063.46875 849.089844 1002.109375 880.117188 C 945.609375 908.464844 907.050781 936.472656 864.46875 980.082031 C 783.496094 1062.597656 738.898438 1173.628906 738.898438 1292.207031 L 738.898438 1323.070312 L 754.992188 1302.269531 C 783.160156 1266.546875 798.582031 1249.273438 840.160156 1207.84375 C 895.316406 1152.664062 944.941406 1111.910156 1002.945312 1073.667969 C 1077.71875 1024.359375 1166.066406 981.589844 1251.066406 953.582031 C 1281.578125 943.515625 1310.746094 934.796719 1311.585938 935.632812 C 1311.921875 936.136719 1304.042969 939.996094 1294.152344 944.523438 C 1223.90625 976.390625 1147.125 1018.992188 1088.445312 1058.40625 C 943.933594 1155.515625 825.40625 1279.460938 730.851562 1431.917969 C 703.695312 1475.863281 675.195312 1531.710938 675.195312 1541.273438 C 675.195312 1547.144531 681.398438 1555.695312 687.765625 1558.714844 C 692.292969 1560.894531 694.976562 1561.0625 699.835938 1559.890625 C 706.039062 1558.378906 706.207031 1558.042969 714.925781 1535.738281 C 725.488281 1508.398438 733.199219 1491.796875 745.269531 1469.488281 C 754.324219 1452.714844 774.945312 1419.171875 780.476562 1411.960938 L 783.328125 1408.269531 L 808.808594 1416.488281 C 894.140625 1444.496094 989.535156 1452.214844 1073.691406 1438.292969 C 1224.410156 1413.300781 1350.144531 1322.734375 1437.824219 1175.976562 C 1508.742188 1057.566406 1550.484375 917.019531 1570.265625 730.679688 C 1572.277344 712.734375 1574.125 695.960938 1574.625 693.277344 C 1574.960938 690.761719 1574.792969 688.75 1574.125 688.75 C 1573.453125 688.75 1566.914062 692.941406 1559.539062 698.144531 Z"/>
  </svg>`;

const LEAF_GREENS = ["#3D7A45", "#2d5e34", "#5a9b63", "#4a7c52", "#6aab6e", "#2a5230", "#7bbf7f"];
const LEAF_DATA_URLS = LEAF_GREENS.map(
  (color) => `data:image/svg+xml;utf8,${encodeURIComponent(LEAF_SVG_TEMPLATE(color))}`,
);

type Leaf = {
  id: number;
  size: number;
  left: number;
  duration: number;
  rotation: number;
  rotDir: number;
  swayAmt: number;
  colorIndex: number;
  opacity: number;
  travelPx: number;
};

/** Decorative drifting leaves behind "Meet the aesthetician". Purely client-side. */
export function FloatingLeaves() {
  const [leaves, setLeaves] = useState<Leaf[]>([]);
  const counter = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    function spawnLeaf() {
      const id = counter.current++;
      const size = 10 + Math.random() * 22;
      const left = Math.random() * 100;
      const duration = 6 + Math.random() * 10;
      const rotation = Math.random() * 360;
      const rotDir = Math.random() > 0.5 ? 1 : -1;
      const swayAmt = 18 + Math.random() * 30;
      const colorIndex = Math.floor(Math.random() * LEAF_GREENS.length);
      const opacity = 0.1 + Math.random() * 0.28;
      const travelPx = (containerRef.current ? containerRef.current.offsetHeight : 600) + size + 20;

      setLeaves((prev) => [
        ...prev,
        { id, size, left, duration, rotation, rotDir, swayAmt, colorIndex, opacity, travelPx },
      ]);

      setTimeout(() => {
        setLeaves((prev) => prev.filter((leaf) => leaf.id !== id));
      }, duration * 1000 + 200);
    }

    for (let index = 0; index < 12; index++) {
      setTimeout(spawnLeaf, index * 400);
    }

    const interval = setInterval(spawnLeaf, 700);
    return () => clearInterval(interval);
  }, []);

  return (
    <div ref={containerRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {leaves.map((leaf) => (
        // Inline data-URL SVGs — nothing for next/image to optimise.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={leaf.id}
          alt=""
          aria-hidden="true"
          src={LEAF_DATA_URLS[leaf.colorIndex]}
          width={leaf.size}
          height={leaf.size}
          style={{
            position: "absolute",
            bottom: 0,
            left: `${leaf.left}%`,
            pointerEvents: "none",
            animation: `leafRise ${leaf.duration}s linear forwards`,
            "--r0": `${leaf.rotation}deg`,
            "--r1": `${leaf.rotation + leaf.rotDir * 45}deg`,
            "--r2": `${leaf.rotation + leaf.rotDir * 90}deg`,
            "--sx": `${leaf.swayAmt}px`,
            "--op": leaf.opacity,
            "--half": `-${leaf.travelPx * 0.5}px`,
            "--full": `-${leaf.travelPx}px`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}
