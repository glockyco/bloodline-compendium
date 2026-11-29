# verification/item-renders Specification

## Purpose
Defines how the lab renders item models, which renders are published and which items have none, so every published render shows the item as the game draws it and a missing render has a recorded reason.

## Requirements

### Requirement: Renders show what the game draws
A render SHALL show the item alone with the character preview's lighting. It SHALL preserve translucent and glowing surfaces and show textures at full detail regardless of when the item is captured.

#### Scenario: Translucent and glowing surfaces
- **WHEN** an item draws a surface that is translucent or only glows
- **THEN** the render preserves that surface and its appearance

#### Scenario: The first render of a session
- **WHEN** an item is rendered right after the game starts and again later in the session
- **THEN** both renders show the same colours

### Requirement: The subject by kind of item
Each render SHALL show the item's own subject as the game draws it: armor as worn in the character preview, held equipment as held, a weapon part as used in smithing, and other objects as seen in the world. Armor that the preview wears but does not draw SHALL use its own world model if there is one. A render SHALL omit the character's body, other equipment, meshes attached to another character, and extra armor meshes not worn on the preview.

#### Scenario: Armor with an unworn extra mesh
- **WHEN** armor draws fitted parts on the preview and also has a loose model that is not worn
- **THEN** the render shows the fitted parts without the loose model or the character's body

#### Scenario: One class used for different smithing parts
- **WHEN** the game's smithing records use one class for several parts with different appearances
- **THEN** the render shows the part associated with the item, or records why its appearance cannot be determined

### Requirement: Worn armor shows on a character that wears nothing else
Armor SHALL be rendered on a character that wears nothing else and whose body carries its own colours, so a render does not depend on what was rendered before it. A skin colour that a piece leaves unset where the body would cover it SHALL show as the character's own.

#### Scenario: Rendering after another piece of armor
- **WHEN** a piece has areas where it does not set its own colours and is rendered after another piece
- **THEN** those areas show the character's own colours, and the result matches a capture taken with no prior piece

### Requirement: Consistent orientation
Renders of items of the same kind SHALL use a consistent view. Armor worn on the back SHALL be seen from behind. Held items SHALL take their orientation from how the game holds them, and weapon parts SHALL be oriented as they fit into an assembled weapon.

#### Scenario: Held items with differently aligned models
- **WHEN** two firearms have models authored along different axes
- **THEN** both renders show the same side view with the muzzle pointing left and the top up

#### Scenario: Parts of an upright weapon
- **WHEN** a blade and a pommel are rendered
- **THEN** the blade's tip points up and the pommel's grip attachment faces up

### Requirement: Both bodies where they differ
Armor whose render shows body meshes SHALL also be rendered on the female body, because the game draws a female counterpart of each body mesh. Other items SHALL have one render.

#### Scenario: A torso piece
- **WHEN** a torso armor item is rendered on both bodies
- **THEN** each render shows the mesh the game draws on that body

### Requirement: A render is checked before it is published
A render SHALL be published only if it shows the complete item at a legible size against a transparent background. An object with no distinctive model of its own SHALL NOT be published using a stand-in.

#### Scenario: A cut-off render
- **WHEN** a render cuts off part of the subject
- **THEN** the render is not published

#### Scenario: A stand-in model
- **WHEN** an item that is not worn, held or used as a weapon part has only a generic model shared with differently named items
- **THEN** it has no published render

### Requirement: Reasons for missing renders
For every item or body a completed sweep leaves without a publishable render, the report SHALL identify the subject and explain why. It SHALL include the capture error when one is available.

#### Scenario: An item without a model
- **WHEN** the game reports that an item's capture draws no mesh
- **THEN** the item has no render and the report records that reason

### Requirement: Renders follow the build
Renders SHALL be taken in a lab copy of the build the site describes and SHALL NOT enter the repository. A full sweep SHALL attempt every published item on each body it needs. It SHALL resume where an earlier sweep stopped and support recapturing on request.

#### Scenario: A sweep stopped halfway
- **WHEN** a sweep is started again after it stopped
- **THEN** it skips items already captured on that body or already recorded as failed, unless recapture was requested
