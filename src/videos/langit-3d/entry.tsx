import { registerRoot, Composition } from "remotion";
import { Langit3D, picks } from "./index";
registerRoot(() => (
  <>
    <Composition
      id="Langit3D"
      component={Langit3D}
      durationInFrames={2160}
      fps={24}
      width={1080}
      height={1920}
      defaultProps={{ preview: false }}
    />
    <Composition
      id="LangitQA"
      component={Langit3D}
      durationInFrames={picks.length}
      fps={24}
      width={540}
      height={960}
      defaultProps={{ preview: true }}
    />
  </>
));
