// Tạo file helper mới

class ArrayHelper {
    static ensureArray(value) {
        if (!value) return [];
        if (Array.isArray(value)) return value;
        return [value];
    }

    static filterAndParseIds(value) {
        const array = this.ensureArray(value);
        return array
            .filter(id => id && id.toString().trim() !== '')
            .map(id => parseInt(id))
            .filter(id => !isNaN(id));
    }
}

module.exports = ArrayHelper;