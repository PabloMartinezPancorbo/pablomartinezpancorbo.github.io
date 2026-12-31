# photo-places-v1.onnx

Depth Anything 3 Small by ByteDance Seed, Apache License 2.0, from the ONNX version by onnx-community.

Changed here: everything except the camera output was removed, attention across photos is computed in slices to save memory,
and the weights were compressed to 8 bits. The script is `tools/export_cameras.py` in the app's source.

Licence text: https://www.apache.org/licenses/LICENSE-2.0

# follow-v1.bin

EdgeTAM by Meta (C. Zhou et al., CVPR 2025), Apache License 2.0, from the ONNX versions by jax-image-tools and clickup.
Packed into one file with weights stored at 16 bits by `tools/export_follow.py`. Nothing else changed.
