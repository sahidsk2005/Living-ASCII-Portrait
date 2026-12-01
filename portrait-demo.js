window.AsciiPortrait = (() => {
    const CHAR_RAMP = " .:-=+*#@";

    const state = {
        image: null,
        ready: false,
        cols: 0,
        rows: 0,
        cells: [],
        offscreen: document.createElement("canvas"),
        offCtx: null,
    };

    state.offCtx = state.offscreen.getContext("2d", { willReadFrequently: true });

    function sampleImage(img, targetCols, targetRows) {
        state.cols = targetCols;
        state.rows = targetRows;
        state.offscreen.width = targetCols;
        state.offscreen.height = targetRows;

        const ctx = state.offCtx;
        ctx.clearRect(0, 0, targetCols, targetRows);

        // Cover-fit the portrait inside the ASCII grid
        const imgRatio = img.width / img.height;
        const cellAspect = 5 / 8;
        const gridRatio = (targetCols * cellAspect) / targetRows;

        let drawW, drawH, offsetX, offsetY;
        if (imgRatio > gridRatio) {
            drawH = targetRows;
            drawW = imgRatio * (targetRows / cellAspect);
            offsetX = (targetCols - drawW) / 2;
            offsetY = 0;
        } else {
            drawW = targetCols;
            drawH = (targetCols * cellAspect) / imgRatio;
            offsetX = 0;
            offsetY = (targetRows - drawH) / 2;
        }

        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        const { data } = ctx.getImageData(0, 0, targetCols, targetRows);

        const cells = [];
        for (let y = 0; y < targetRows; y++) {
            for (let x = 0; x < targetCols; x++) {
                const idx = (y * targetCols + x) * 4;
                const r = data[idx];
                const g = data[idx + 1];
                const b = data[idx + 2];
                const a = data[idx + 3] / 255;

                // Lift the fine bright strokes in the uploaded ASCII artwork.
                let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                lum = Math.max(0, Math.min(1, (Math.pow(lum, 0.32) - 0.12) * 1.4)) * a;

                const luminanceAt = (sampleX, sampleY) => {
                    sampleX = Math.max(0, Math.min(targetCols - 1, sampleX));
                    sampleY = Math.max(0, Math.min(targetRows - 1, sampleY));
                    const sampleIdx = (sampleY * targetCols + sampleX) * 4;
                    return (0.299 * data[sampleIdx] +
                        0.587 * data[sampleIdx + 1] +
                        0.114 * data[sampleIdx + 2]) / 255;
                };

                const gx = Math.abs(luminanceAt(x + 1, y) - luminanceAt(x - 1, y));
                const gy = Math.abs(luminanceAt(x, y + 1) - luminanceAt(x, y - 1));
                const edge = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 2.4);
                lum = Math.max(0, Math.min(1, lum * 0.92 + edge * 0.12));

                cells.push({
                    x,
                    y,
                    lum,
                    phase: (x * 0.23 + y * 0.37) % (Math.PI * 2),
                });
            }
        }

        state.cells = cells;
        state.ready = true;
    }

    function loadImageFromSrc(src) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
            state.image = img;
            state.ready = true;
            window.dispatchEvent(new Event("portrait:loaded"));
        };
        img.onerror = () => {
            // Fallback: generate a clean procedural silhouette if assets/portrait.jpg is missing
            const fallback = document.createElement("canvas");
            fallback.width = 400;
            fallback.height = 500;
            const fCtx = fallback.getContext("2d");

            const grad = fCtx.createRadialGradient(200, 175, 20, 200, 220, 180);
            grad.addColorStop(0, "#ffffff");
            grad.addColorStop(0.55, "#888888");
            grad.addColorStop(1, "#000000");

            fCtx.fillStyle = "#000000";
            fCtx.fillRect(0, 0, 400, 500);

            // Head + shoulders silhouette
            fCtx.fillStyle = grad;
            fCtx.beginPath();
            fCtx.ellipse(200, 175, 78, 98, 0, 0, Math.PI * 2);
            fCtx.fill();

            fCtx.beginPath();
            fCtx.ellipse(200, 430, 145, 130, 0, Math.PI, Math.PI * 2);
            fCtx.fill();

            const fallbackImg = new Image();
            fallbackImg.onload = () => {
                state.image = fallbackImg;
                state.ready = true;
                window.dispatchEvent(new Event("portrait:loaded"));
            };
            fallbackImg.src = fallback.toDataURL();
        };
        img.src = src;
    }

    // This experience is locked to the uploaded portrait.
    loadImageFromSrc("assets/portrait.jpg");

    return {
        CHAR_RAMP,
        sampleImage,
        getState: () => state,
    };
})();