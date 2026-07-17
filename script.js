const input = document.getElementById('input');
const canvas = document.getElementById('canvas');

input.addEventListener('change', function(event) {
    const file = event.target.files[0];
    if (!file) return; // Защита на случай, если выбор файла отменили

    const reader = new FileReader();

    reader.onload = function() {
        const img = new Image();
        img.onload = function() {
            const ctx = canvas.getContext('2d');
            canvas.width = img.width;
            canvas.height = img.height;

            ctx.drawImage(img, 0, 0);

            ctx.filter = 'none';

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const pixels = [];
            for (let i = 0; i < imageData.data.length; i += 4) {
                pixels.push({
                    r: imageData.data[i],
                    g: imageData.data[i + 1],
                    b: imageData.data[i + 2]
                });
            }
            
            const groups = medianCut(pixels, 5);
            console.log('Количество групп:', groups.length);
            console.log('Размеры групп:', groups.map(g => g.length));
            
            const palette = groups.map(group => averageColor(group));
            console.log('Палитра:', palette);
            
            renderPalette(palette);
        }
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
});

function getColorRange(pixels) {
    let minR = 255, maxR = 0;
    let minG = 255, maxG = 0;
    let minB = 255, maxB = 0;

    for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i];
        if (p.r < minR) minR = p.r;
        if (p.r > maxR) maxR = p.r;

        if (p.g < minG) minG = p.g;
        if (p.g > maxG) maxG = p.g;

        if (p.b < minB) minB = p.b;
        if (p.b > maxB) maxB = p.b;
    }

    return {
        r: [minR, maxR],
        g: [minG, maxG],
        b: [minB, maxB]
    };
}

function getChannelToSplit(range) {
    const rangeR = range.r[1] - range.r[0];
    const rangeG = range.g[1] - range.g[0];
    const rangeB = range.b[1] - range.b[0];

    const mathMax = Math.max(rangeR, rangeG, rangeB);

    if (mathMax === rangeR) {
        return 'r';
    } else if (mathMax === rangeG) {
        return 'g';
    } else {
        return 'b';
    }
}

function splitByMedian(pixels, channel) {
    const sortedPixels = [...pixels].sort((a, b) => a[channel] - b[channel]);
    const mid = Math.floor(sortedPixels.length / 2);
    const firstH = sortedPixels.slice(0, mid);
    const secondH = sortedPixels.slice(mid);
    return [firstH, secondH];
}

function medianCut(pixels, targetCount) {
    let groups = [pixels];

    while (groups.length < targetCount) {
        let maxIndex = 0;
        let maxLength = 0;

        for (let i = 0; i < groups.length; i++) {
            if (groups[i].length > maxLength) {
                maxLength = groups[i].length;
                maxIndex = i;
            }
        }
        const biggestGroup = groups.splice(maxIndex, 1)[0];
        const range = getColorRange(biggestGroup);
        const channel = getChannelToSplit(range);
        const [group1, group2] = splitByMedian(biggestGroup, channel);
        groups.push(group1);
        groups.push(group2);
    }

    return groups;
}

function toHex(n) {
    return n.toString(16).padStart(2, '0');
}

function averageColor(group) {
    let sumR = 0, sumG = 0, sumB = 0;
    for (let i = 0; i < group.length; i++) {
        sumR += group[i].r;
        sumG += group[i].g;
        sumB += group[i].b;
    }
    const avgR = Math.round(sumR / group.length);
    const avgG = Math.round(sumG / group.length);
    const avgB = Math.round(sumB / group.length);

    return '#' + toHex(avgR) + toHex(avgG) + toHex(avgB);
}

// НАШ ОБНОВЛЕННЫЙ ЦЕНТР СТИЛЯ ГРАДИЕНТА
function renderPalette(palette) {
    // Вспомогательная функция для примерной оценки яркости HEX-цвета
    const getBrightness = (hex) => {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return 0.299 * r + 0.587 * g + 0.114 * b; // Классическая формула яркости
    };

    // Сортируем палитру: от самых ярких цветов к самым темным
    // Таким образом, самый сочный цвет окажется в центре (at center), а темные уйдут в тень по краям
    const sortedPalette = [...palette].sort((a, b) => getBrightness(b) - getBrightness(a));

    // Собираем радиальный градиент из отсортированных цветов
    const gradientString = `radial-gradient(circle at center, ${sortedPalette.join(', ')})`;

    document.body.style.background = gradientString;
    document.body.style.backgroundAttachment = 'fixed';
}