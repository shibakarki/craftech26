# Rendering rules
- Resolve Minecraft block models from vanilla model data, preserving authored face UV rotations and deriving omitted UVs from element bounds, because default box UVs stretch or misorient textures.
- Classify full cubes from resolved geometry rather than names, because containers and utility blocks are not necessarily cubes.
- Keep full profiles owner/admin-only; public invoker wrappers call content-scoped username and aggregate-count helpers in the non-exposed profile_privacy schema, because public views must not expose complete account records.