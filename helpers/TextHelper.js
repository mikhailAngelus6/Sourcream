function repairMojibake(value) {
    if (typeof value !== 'string') return value;
    let result = value;
    const windows1252Bytes = new Map([
        ['€', 0x80], ['‚', 0x82], ['ƒ', 0x83], ['„', 0x84], ['…', 0x85], ['†', 0x86],
        ['‡', 0x87], ['ˆ', 0x88], ['‰', 0x89], ['Š', 0x8a], ['‹', 0x8b], ['Œ', 0x8c],
        ['Ž', 0x8e], ['‘', 0x91], ['’', 0x92], ['“', 0x93], ['”', 0x94], ['•', 0x95],
        ['–', 0x96], ['—', 0x97], ['˜', 0x98], ['™', 0x99], ['š', 0x9a], ['›', 0x9b],
        ['œ', 0x9c], ['ž', 0x9e], ['Ÿ', 0x9f]
    ]);

    // Repair only the garbled byte sequences so legitimate Unicode stays intact.
    for (let pass = 0; pass < 2; pass += 1) {
        let changed = false;
        const repaired = result.replace(/(?:[ÃÂ][\u0080-\u00bf]|â[\u0080-\u00bf]{1,2}|â[€‘’“”™œž][™œž¦]?)/gu, sequence => {
            const bytes = [...sequence].map(char => {
                const codePoint = char.codePointAt(0);
                return codePoint <= 0xff ? codePoint : windows1252Bytes.get(char);
            });
            if (bytes.some(byte => byte === undefined)) return sequence;
            const decoded = Buffer.from(bytes).toString('utf8');
            if (decoded.includes('\uFFFD') || decoded === sequence) return sequence;
            changed = true;
            return decoded;
        });
        if (!changed) break;
        result = repaired;
    }

    return result;
}

const knownLabels = new Map([
    ['sedang tayang', 'Airing'],
    ['ongoing', 'Airing'],
    ['currently airing', 'Airing'],
    ['selesai tayang', 'Completed'],
    ['selesai', 'Completed'],
    ['finished airing', 'Completed'],
    ['baru rilis', 'New Release'],
    ['musim ini', 'This Season'],
    ['tersedia', 'Available'],
    ['belum tersedia', 'Unavailable'],
    ['tidak diketahui', 'Unknown']
]);

function repairTextFields(value) {
    if (typeof value === 'string') {
        const repaired = repairMojibake(value).trim();
        return knownLabels.get(repaired.toLowerCase()) || repaired;
    }
    if (Array.isArray(value)) return value.map(repairTextFields);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, repairTextFields(child)]));
    }
    return value;
}

function formatDateLabel(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    const timestamp = Date.parse(value);
    if (!Number.isNaN(timestamp)) {
        return new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC'
        }).format(timestamp);
    }
    return value.trim();
}

module.exports = { repairMojibake, repairTextFields, formatDateLabel };
