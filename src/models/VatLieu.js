const db = require('../config/database');

class VatLieu {
    constructor(ten_vat_lieu) {
        this.ten_vat_lieu = ten_vat_lieu;
    }

    // Lấy tất cả vật liệu
    static async getAll() {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM vat_lieu';
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Tạo vật liệu mới
    static async create(materialData) {
        const { ten_vat_lieu } = materialData;
        return new Promise((resolve, reject) => {
            const query = 'INSERT INTO vat_lieu (ten_vat_lieu) VALUES (?)';
            db.query(query, [ten_vat_lieu], (err, result) => {
                if (err) reject(err);
                else resolve(result.insertId);
            });
        });
    }

    // Lấy vật liệu theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM vat_lieu WHERE id = ?';
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Cập nhật vật liệu
    static async update(id, materialData) {
        const { ten_vat_lieu } = materialData;
        return new Promise((resolve, reject) => {
            const query = 'UPDATE vat_lieu SET ten_vat_lieu = ? WHERE id = ?';
            db.query(query, [ten_vat_lieu, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Xóa vật liệu (hard delete)
    static async delete(id) {
        return new Promise((resolve, reject) => {
            const query = 'DELETE FROM vat_lieu WHERE id = ?';
            db.query(query, [id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }
}

module.exports = VatLieu;