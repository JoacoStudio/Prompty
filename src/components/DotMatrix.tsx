import React from "react";

// 5x7 dot-matrix font for digits 0-9
const DIGITS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
};

interface DotNumberProps {
  value: number | string;
  dotSize?: number;
  gap?: number;
  accentLast?: boolean;
}

export const DotNumber: React.FC<DotNumberProps> = ({
  value,
  dotSize = 5,
  gap = 2,
  accentLast = false,
}) => {
  const chars = String(value).split("");
  return (
    <div className="inline-flex items-center" style={{ gap: gap * 4 }}>
      {chars.map((ch, idx) => {
        const grid = DIGITS[ch] ?? DIGITS["0"];
        const isAccent = accentLast && idx === chars.length - 1;
        return (
          <div
            key={`${ch}-${idx}`}
            className="grid"
            style={{
              gridTemplateColumns: `repeat(5, ${dotSize}px)`,
              gap: `${gap}px`,
            }}
          >
            {grid.flatMap((row, rIdx) =>
              row.split("").map((cell, cIdx) => {
                const active = cell === "1";
                return (
                  <span
                    key={`${rIdx}-${cIdx}`}
                    className="rounded-full transition-colors duration-200"
                    style={{
                      width: dotSize,
                      height: dotSize,
                      backgroundColor: active
                        ? isAccent
                          ? "#FF6200"
                          : "#FFFFFF"
                        : "rgba(255, 255, 255, 0.08)",
                    }}
                  />
                );
              })
            )}
          </div>
        );
      })}
    </div>
  );
};

interface DotWeeklyChartProps {
  data: { label: string; count: number }[];
  maxRows?: number;
  dotSize?: number;
  gap?: number;
}

export const DotWeeklyChart: React.FC<DotWeeklyChartProps> = ({
  data,
  maxRows = 8,
  dotSize = 5,
  gap = 3,
}) => {
  const maxVal = Math.max(1, ...data.map((d) => d.count));
  const todayIdx = (new Date().getDay() + 6) % 7; // 0 = Lun, 6 = Dom

  return (
    <div className="flex items-end justify-between w-full gap-2">
      {data.map((item, colIdx) => {
        const filledRows =
          item.count === 0 ? 0 : Math.max(1, Math.round((item.count / maxVal) * maxRows));
        const isPeak = item.count > 0 && item.count === maxVal;
        const isToday = colIdx === todayIdx;

        return (
          <div key={item.label} className="flex flex-col items-center gap-2 flex-1">
            <div
              className="flex flex-col-reverse items-center"
              style={{ gap: `${gap}px` }}
            >
              {Array.from({ length: maxRows }).map((_, rIdx) => {
                const active = rIdx < filledRows;
                return (
                  <span
                    key={rIdx}
                    className="rounded-full transition-colors duration-200"
                    style={{
                      width: dotSize,
                      height: dotSize,
                      backgroundColor: active
                        ? isPeak || isToday
                          ? "#FF6200"
                          : "#FFFFFF"
                        : "rgba(255, 255, 255, 0.08)",
                    }}
                  />
                );
              })}
            </div>
            <span
              className={`text-[10px] ${
                isToday ? "text-[#FF6200] font-medium" : "text-[#FFFFFF]/40"
              }`}
            >
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

interface DotFolderBarsProps {
  items: { name: string; count: number }[];
  maxCols?: number;
}

export const DotFolderBars: React.FC<DotFolderBarsProps> = ({
  items,
  maxCols = 14,
}) => {
  const maxVal = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="flex flex-col gap-2.5 w-full">
      {items.slice(0, 4).map((item, idx) => {
        const filled =
          item.count === 0 ? 0 : Math.max(1, Math.round((item.count / maxVal) * maxCols));
        return (
          <div key={item.name} className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#FFFFFF]/70 truncate w-20">
              {item.name}
            </span>
            <div className="flex items-center gap-1 flex-1 justify-end">
              {Array.from({ length: maxCols }).map((_, cIdx) => {
                const active = cIdx < filled;
                return (
                  <span
                    key={cIdx}
                    className="size-[5px] rounded-full"
                    style={{
                      backgroundColor: active
                        ? idx === 0
                          ? "#FF6200"
                          : "#FFFFFF"
                        : "rgba(255, 255, 255, 0.08)",
                    }}
                  />
                );
              })}
            </div>
            <span className="text-[10px] text-[#FFFFFF]/40 w-4 text-right">
              {item.count}
            </span>
          </div>
        );
      })}
    </div>
  );
};
