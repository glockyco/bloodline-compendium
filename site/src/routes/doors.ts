export interface Door {
	href: string;
	name: string;
	picture: string;
	/** A thing stands whole in the arch, a person from the waist up, and a scene is a photograph. */
	shape: 'thing' | 'person' | 'scene';
}
