# Glass and basin integration

The entry and atrium share a 9 mm, IOR 1.52 pane with procedural roughness. Thickness, tint, and probe positions are settings. Cinematic Ultra captures a 256 px half-float cube at the entrance or atrium when the active zone or sky texture changes. The renderer prefilters it for physical reflections. The probe omits the glass, water and oil mirror to avoid recursive reflections. This approximates the view at a pane, especially at the edge of a zone. Other detailed profiles retain the sky environment. Software uses the transparent fallback.

The projected caustic now follows a refracted solar direction on the basin bed and four submerged inner walls. The additive overlay writes no depth and uses logarithmic depth testing. It is excluded on software and disabled with physical water. No lamp, collision surface or baked chart was moved. The wave pattern is procedural. Outdoor rain rings remain on the exposed water, with no rainfall inside the oil hall.

Cinematic Ultra restores the surrounding zones and omnidirectional tree instances before refreshing its cube. It excludes the caustic overlay with the water. The main view resumes visitor culling after capture.

Detailed water uses the modelled 1.245 m from the top surface to the bed. The refracted ray ends at the first wall or bed for screen sampling and absorption. Two offset fields jitter the simulated rain contacts. Off-screen content remains unavailable to the transmission buffer.
