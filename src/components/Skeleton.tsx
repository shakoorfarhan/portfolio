"use client";
import React from "react";

interface SkeletonProps {
  count?: number; // how many blocks to render
  height?: number;
  width?: number | string;
  style?: React.CSSProperties;
}

export default function Skeleton({
  count = 1,
  height = 20,
  width = "100%",
  style = {},
}: SkeletonProps) {
  const skeletons = Array.from({ length: count });

  return (
    <>
      {skeletons.map((_, i) => (
        <div
          key={i}
          style={{
            width,
            height,
            borderRadius: 4,
            marginBottom: 10,
            background: "linear-gradient(90deg, #eee, #f5f5f5, #eee)",
            backgroundSize: "200% 100%",
            animation: "skeleton-shimmer 1.5s infinite",
            ...style,
          }}
        />
      ))}
    </>
  );
}