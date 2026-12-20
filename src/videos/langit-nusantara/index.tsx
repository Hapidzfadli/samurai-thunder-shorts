import React, {useLayoutEffect, useRef, useState} from "react";
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {draw} from "./film.mjs";
import captions from "./captions.json";

export const LangitNusantara: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [skies, setSkies] = useState<HTMLImageElement[]>([]);
  useLayoutEffect(() => {
    const handle = delayRender("Loading Langit Nusantara sky layers");
    let active = true;
    const images = [0, 1].map((index) => {
      const image = new Image();
      image.src = staticFile(`langit/sky${index}.jpg`);
      return image;
    });
    Promise.all([...images.map((image) => image.decode()), document.fonts.load("36px Anton")])
      .then(() => {
        if (active) {
          setSkies(images);
          continueRender(handle);
        }
      })
      .catch((error) => { if (active) cancelRender(error); });
    return () => { active = false; continueRender(handle); };
  }, []);
  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context || !skies.length) return;
    context.setTransform(width / 540, 0, 0, height / 960, 0, 0);
    draw(context, frame / fps, skies, captions);
  }, [frame, fps, width, height, skies]);
  return <AbsoluteFill style={{backgroundColor: "#09172c"}}>
    <canvas ref={canvas} width={width} height={height}/>
    <Audio src={staticFile("audio/langit_master.mp3")}/>
  </AbsoluteFill>;
};
