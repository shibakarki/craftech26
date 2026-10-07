# Rendering rules
- Resolve Minecraft block models from vanilla model data, preserving authored face UV rotations and deriving omitted UVs from element bounds, because default box UVs stretch or misorient textures.
- Classify full cubes from resolved geometry rather than names, because containers and utility blocks are not necessarily cubes.