# Glass and basin integration

The entry and atrium share a 9 mm, IOR 1.52 pane with procedural roughness. Thickness, tint, and probe positions are settings. Cinematic Ultra captures a 256 px half-float cube at the entrance or atrium when the active zone or sky texture changes. The renderer prefilters it for physical reflections. The probe omits the glass, water and oil mirror to avoid recursive reflections. This approximates the view at a pane, especially at the edge of a zone. Other detailed profiles retain the sky environment. Software uses the transparent fallback.
