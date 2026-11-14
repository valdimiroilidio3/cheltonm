"use client";

import { ComponentProps, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

type DrawTextProps = {
  afterFill?: boolean;
  color?: string;
  fontSize?: number;
  letterSpacing?: number;
  oneByOne?: boolean;
  strokeWidth?: number;
  text: string;
  wordSpacing?: number;
} & ComponentProps<"svg">;

export const DrawLineText = ({
  text,
  oneByOne = true,
  afterFill = true,
  color = "currentColor",
  fontSize = 40,
  wordSpacing = 10,
  strokeWidth = 1,
  letterSpacing = 0,
  className,
  style,
  ...props
}: DrawTextProps) => {
  const wrapperRef = useRef<SVGSVGElement | null>(null);

  const [textDimension, setTextDimension] = useState<{ height: number; width: number }>({
    height: 0,
    width: 0,
  });

  useGSAP(
    () => {
      const wrapperChildren = wrapperRef.current?.children;
      if (!wrapperChildren) return;
      const children = Array.from(wrapperChildren) as SVGTextElement[];
      let totalWidth = 0;
      let maxHeight = 0;

      children.forEach((el, index) => {
        el.setAttribute("x", totalWidth + "px");
        const elementWidth = el.getBoundingClientRect().width;
        const elementHeight = el.getBoundingClientRect().height;
        if (elementHeight > maxHeight) {
          maxHeight = elementHeight;
        }
        totalWidth +=
          +(elementWidth === 0 ? wordSpacing : elementWidth) +
          (children.length - 1 !== index ? letterSpacing : 0);
        const length = el.getComputedTextLength() * 8;
        el.style.strokeDasharray = length + "px";
        el.style.strokeDashoffset = length + "px";
      });

      setTextDimension({ width: totalWidth, height: maxHeight });

      const textChildren = children.filter((el) => el.getBoundingClientRect().width !== 0);

      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });

      // Step 1: Draw strokes
      tl.to(textChildren, {
        strokeDashoffset: 0,
        duration: 2.2,
        ease: "power2.inOut",
        stagger: oneByOne ? 0.12 : 0,
      });

      // Step 2: Fill text
      if (afterFill) {
        tl.to(textChildren, {
          fillOpacity: 1,
          duration: 0.6,
          ease: "power4.in",
          stagger: {
            amount: 0.2,
            from: "center",
          },
        });
      }

      // Step 3: Hold filled state, then reset for next loop iteration
      tl.to(textChildren, {
        fillOpacity: 0,
        strokeDashoffset: (_index, target: SVGTextElement) => {
          return target.getComputedTextLength() * 8;
        },
        duration: 0.9,
        ease: "power2.inOut",
        delay: 2,
      });
    },
    { scope: wrapperRef, dependencies: [text, fontSize, strokeWidth, letterSpacing, wordSpacing] },
  );

  return (
    <svg
      {...props}
      ref={wrapperRef}
      className={className}
      style={{
        userSelect: "none",
        width: textDimension.width > 0 ? textDimension.width + "px" : "auto",
        height: textDimension.height > 0 ? textDimension.height * 1.15 + "px" : "auto",
        maxWidth: "100%",
        overflow: "visible",
        ...style,
      }}
    >
      {text.split("").map((char, i) => (
        <text
          key={i}
          style={{
            stroke: color,
            fill: color,
            fillOpacity: 0,
            fontSize: fontSize,
            strokeWidth: `${strokeWidth}px`,
            dominantBaseline: "hanging",
          }}
          y={0}
        >
          {char}
        </text>
      ))}
    </svg>
  );
};

export default DrawLineText;
