const db = require('../config/database');

class DonViBan {
    constructor(ten_don_vi, so_luong_quy_doi) {
        this.ten_don_vi = ten_don_vi;
        this.so_luong_quy_doi = so_luong_quy_doi;
    }

    // Lấy tất cả đơn vị bán
    static async getAll() {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM don_vi_ban';
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Tạo đơn vị bán mới
    static async create(donViBanData) {
        const { ten_don_vi, so_luong_quy_doi } = donViBanData;
        return new Promise((resolve, reject) => {
            const query = 'INSERT INTO don_vi_ban (ten_don_vi, so_luong_quy_doi) VALUES (?, ?)';
            db.query(query, [ten_don_vi, so_luong_quy_doi], (err, result) => {
                if (err) reject(err);
                else resolve(result.insertId);
            });
        });
    }

    // Lấy đơn vị bán theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM don_vi_ban WHERE id = ?';
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Cập nhật đơn vị bán
    static async update(id, donViBanData) {
        const { ten_don_vi, so_luong_quy_doi } = donViBanData;
        return new Promise((resolve, reject) => {
            const query = 'UPDATE don_vi_ban SET ten_don_vi = ?, so_luong_quy_doi = ? WHERE id = ?';
            db.query(query, [ten_don_vi, so_luong_quy_doi, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Xóa đơn vị bán (hard delete)
    static async delete(id) {
        return new Promise((resolve, reject) => {
            const query = 'DELETE FROM don_vi_ban WHERE id = ?';
            db.query(query, [id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }
}

module.exports = DonViBan;