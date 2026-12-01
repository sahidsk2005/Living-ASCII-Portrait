(() => {
    const canvas = document.getElementById("stage");
    const ctx = canvas.getContext("2d");

    const CELL_WIDTH = 5;
    const CELL_HEIGHT = 8;
    const POINTER = { x: -9999, y: -9999, active: false };

    let cols = 0;
    let rows = 0;

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const displayWidth = canvas.clientWidth;
        const displayHeight = canvas.clientHeight;
        canvas.width = Math.floor(displayWidth * dpr);
        canvas.height = Math.floor(displayHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        cols = Math.max(20, Math.floor(displayWidth / CELL_WIDTH));
        rows = Math.max(20, Math.floor(displayHeight / CELL_HEIGHT));

        const state = window.AsciiPortrait.getState();
        if (state.image) {
            window.AsciiPortrait.sampleImage(state.image, cols, rows);
        }
    }

    window.addEventListener("resize", resize);
    window.addEventListener("portrait:loaded", resize);

    canvas.addEventListener("pointermove", (event) => {
        const rect = canvas.getBoundingClientRect();
        POINTER.x = event.clientX - rect.left;
        POINTER.y = event.clientY - rect.top;
        POINTER.active = true;
    });

    canvas.addEventListener("pointerleave", () => {
        POINTER.active = false;
    });

    function render(timeMs) {
        const state = window.AsciiPortrait.getState();
        const ramp = window.AsciiPortrait.CHAR_RAMP;
        const time = timeMs * 0.0018;

        const background = ctx.createRadialGradient(
            canvas.clientWidth * 0.5,
            canvas.clientHeight * 0.42,
            20,
            canvas.clientWidth * 0.5,
            canvas.clientHeight * 0.5,
            Math.max(canvas.clientWidth, canvas.clientHeight) * 0.72
        );
        background.addColorStop(0, "#141414");
        background.addColorStop(0.58, "#080808");
        background.addColorStop(1, "#010101");
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);

        if (state.image) {
            const cropSize = Math.min(state.image.width, state.image.height);
            const cropX = (state.image.width - cropSize) / 2;
            ctx.drawImage(
                state.image,
                cropX,
                0,
                cropSize,
                cropSize,
                0,
                0,
                canvas.clientWidth,
                canvas.clientHeight
            );
        }

        if (state.ready && state.cells.length > 0) {
            ctx.font = `700 ${CELL_HEIGHT}px "Courier New", Courier, monospace`;
            ctx.textBaseline = "top";
            ctx.globalAlpha = 0.42;

            for (let i = 0; i < state.cells.length; i++) {
                const cell = state.cells[i];

                const px = cell.x * CELL_WIDTH;
                const py = cell.y * CELL_HEIGHT;
                let lum = Math.min(1, Math.max(0, cell.lum + Math.sin(time + cell.phase) * 0.10));
                let offsetX = 0;
                let offsetY = 0;
                let influence = 0;

                if (POINTER.active) {
                    const dx = px + CELL_WIDTH / 2 - POINTER.x;
                    const dy = py + CELL_HEIGHT / 2 - POINTER.y;
                    const distance = Math.hypot(dx, dy);
                    const radius = 96;
                    if (distance < radius) {
                        influence = 1 - distance / radius;
                        const angle = Math.atan2(dy, dx);
                        const force = influence * 1.5;
                        offsetX = Math.cos(angle) * force;
                        offsetY = Math.sin(angle) * force;
                        lum = Math.min(1, lum + influence * 0.18);
                    }
                }

                const charIndex = Math.floor(lum * (ramp.length - 1));
                const gray = Math.floor(65 + lum * 190);
                ctx.fillStyle = `rgb(${gray}, ${gray}, ${gray})`;
                ctx.fillText(ramp[charIndex], px + offsetX, py + offsetY);
            }
            ctx.globalAlpha = 1;
        }

        requestAnimationFrame(render);
    }

    resize();
    requestAnimationFrame(render);
})();