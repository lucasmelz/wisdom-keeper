/** The light every Gallery scene draws its Cards in. */
export const GalleryLights = () => (
	<>
		<ambientLight intensity={1.6} />
		<directionalLight position={[5, 10, 20]} intensity={1.2} />
	</>
);
