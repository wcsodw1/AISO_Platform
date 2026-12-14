# Product image sources

Product imagery is used only when the hardware identity can be matched to an official manufacturer page.

| File | Product | Source |
|---|---|---|
| `rog-flow-z13-gz302.webp` | ROG Flow Z13 (2025) GZ302 / Ryzen AI MAX+ 395 | ASUS ROG official product page: <https://rog.asus.com/laptops/rog-flow/rog-flow-z13-2025/> |
| `tuf-gaming-a14-fa401ea.webp` | ASUS TUF Gaming A14 (2026) FA401EA / Ryzen AI MAX+ 392 | ASUS official product page: <https://www.asus.com/laptops/for-gaming/tuf-gaming/asus-tuf-gaming-a14-2026-fa401ea/> |
| `aiso1-ai-max395.png` | AISO1 AI MAX395 silver workstation | User-supplied product screenshot, isolated to a transparent catalog asset on 2026-08-31 |
| `aiso1-ai-max395-3d.png` | AISO1 AI MAX395 interactive preview asset | Copied from the user-supplied `AISO-3D-Product-Card-v1` prototype on 2026-09-01; transparent 1536×1024 cutout retained without replacing the standard catalog image |
| `gb10-ai-workstation.png` | GB10 AI Workstation source media | User-supplied chassis screenshot, reconstructed as a dark studio catalog image on 2026-08-31; retained as the original source |
| `gb10-ai-workstation-cutout.png` | GB10 AI Workstation transparent product media | Background-extracted from `gb10-ai-workstation.png` on 2026-09-01; exact system model pending |
| `nvidia-rtx-pro-6000-server.jpeg` | NVIDIA RTX PRO 6000 Blackwell Server Edition (air-cooled GPU) | NVIDIA official product page: <https://www.nvidia.com/en-us/data-center/rtx-pro-6000-blackwell-server-edition/> |
| `pro6000-server-chassis-cutout.png` | PRO6000 2-GPU system appearance | Upper closed server chassis from the user-supplied AISO / TPI server presentation, isolated on 2026-09-01 |
| `pro6000-8gpu-server-cutout.png` | PRO6000 8-GPU system appearance | Lower open server chassis with eight visible accelerator modules from the user-supplied AISO / TPI server presentation, isolated on 2026-09-01 |
| `dgx-b200-cutout.png` | NVIDIA DGX B200 | NVIDIA official DGX B200 product page: <https://www.nvidia.com/en-us/data-center/dgx-b200/>; cropped and isolated on 2026-12-10 |
| `dgx-b300-cutout.png` | NVIDIA DGX B300 | NVIDIA official DGX B300 product page: <https://www.nvidia.com/en-us/data-center/dgx-b300/>; isolated on 2026-09-01 |
| `hgx-h100-supermicro.jpg` / `hgx-h100-supermicro-cutout.png` | Supermicro SYS-821GE-TNHR eight-GPU HGX H100 chassis; the `-cutout.png` is the same photo with the background removed (去背處理) | [Supermicro system product page](https://www.supermicro.com/en/products/system/GPU/8U/SYS-821GE-TNHR) |
| `dgx-h200-system.jpg` / `dgx-h200-system-cutout.png` | NVIDIA DGX H200 system, three-quarter view; the `-cutout.png` is the same photo with the background removed (去背處理) | [START CDC DGX H200 product gallery](https://startcdc.com/produkt/dgx-h200) |
| `dgx-b200-reference.png` | DGX B200 chassis for the VIS equipment comparison | [NVIDIA DGX B200 User Guide, front view with bezel](https://docs.nvidia.com/dgx/dgxb200-user-guide/introduction-to-dgxb200.html) |
| `showcase-server.webp` | Home use-case demo (image understanding); not a catalog image | Cropped and resized from `pro6000-8gpu-server-cutout.png` on 2026-12-14 |
| `sparkle-arc-pro-b70-blower.webp` | SPARKLE Intel Arc Pro B70 32GB Blower / SBP70W-32G | SPARKLE official product page: <https://www.sparkle.com.tw/en/products/view/23a450ddb59E>; official transparent 2000×2000 PNG converted to 1200×1200 WebP on 2026-11-12 |
| `sparkle-arc-pro-b60-blower.webp` | SPARKLE Intel Arc Pro B60 24GB Blower | SPARKLE official product page: <https://www.sparkle.com.tw/en/products/view/26C8B0add19C>; official transparent 2000×2000 PNG converted to 1200×1200 WebP on 2026-11-12 |

Official assets were downloaded from the listed manufacturer pages on 2026-08-31, 2026-09-01 or 2026-11-12. Original GB10 and RTX PRO 6000 source files are retained, but the live catalog now uses transparent system cutouts. The GB10 and PRO6000 chassis images are configuration references derived from user-supplied material; replace them with approved exact-SKU photography when the final enclosure and vendor configuration are confirmed. The B60 and B70 images represent SPARKLE's official blower cards; the exact partner SKU installed in each benchmark host still needs host-side confirmation. DGX B300 hardware fields follow NVIDIA's published system specifications.
