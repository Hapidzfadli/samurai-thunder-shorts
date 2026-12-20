import React from 'react';
import {CanvasImage, staticFile} from 'remotion';

export const Cloud1: React.FC = () => {
	return (
		<CanvasImage
			src={staticFile("langit/cloud1.png")}
			durationInFrames={90}
		/>
	);
};
