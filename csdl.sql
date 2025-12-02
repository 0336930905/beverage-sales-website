-- MySQL dump 10.13  Distrib 8.0.40, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: beveragestoredb
-- ------------------------------------------------------
-- Server version	8.4.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CINSERT INTO `nguoi_dung` VALUES (1,'$2b$10$t.4MHAnZ9zfWgTdW0ndKBucQSq9Psv.a/aTkf/C0dXz5EAGOnN0PW','nva','nva@gmail.com','0155587955',3,_binary '','2025-06-23 03:40:39','2025-06-23 17:20:03',0),(2,'$2b$10$Sy5IZdmwTZQwxt2eMUa2LOwGHZcCnhGUnQPaAWO0P4gYf.Glj/Syi','nvb','nvb@gmail.com','1584665555',2,_binary '','2025-06-23 03:44:06','2025-06-23 17:42:00',0),(3,'$2b$10$qG.hknRyEf40vvGspHziM.harFkh/H106xlGgsNdMrbQCvLWbwsju','nvc','nvc@gmail.com','1234567895',1,_binary '','2025-06-23 03:44:37','2025-06-23 17:42:14',0);ECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `bien_the_san_pham`
--

DROP TABLE IF EXISTS `bien_the_san_pham`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bien_the_san_pham` (
  `id` int NOT NULL AUTO_INCREMENT,
  `san_pham_id` int NOT NULL,
  `don_vi_ban_id` int NOT NULL,
  `vat_lieu_id` int NOT NULL,
  `gia_ban` decimal(10,2) NOT NULL,
  `gia_nhap` decimal(10,2) DEFAULT NULL,
  `ma_sku` varchar(50) DEFAULT NULL,
  `trong_luong` decimal(8,2) DEFAULT NULL,
  `kich_thuoc` varchar(100) DEFAULT NULL,
  `trang_thai` bit(1) DEFAULT b'1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `san_pham_id` (`san_pham_id`,`don_vi_ban_id`,`vat_lieu_id`),
  UNIQUE KEY `ma_sku` (`ma_sku`),
  KEY `don_vi_ban_id` (`don_vi_ban_id`),
  KEY `vat_lieu_id` (`vat_lieu_id`),
  KEY `IX_bien_the_san_pham_san_pham` (`san_pham_id`),
  CONSTRAINT `bien_the_san_pham_ibfk_1` FOREIGN KEY (`san_pham_id`) REFERENCES `san_pham` (`id`),
  CONSTRAINT `bien_the_san_pham_ibfk_2` FOREIGN KEY (`don_vi_ban_id`) REFERENCES `don_vi_ban` (`id`),
  CONSTRAINT `bien_the_san_pham_ibfk_3` FOREIGN KEY (`vat_lieu_id`) REFERENCES `vat_lieu` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bien_the_san_pham`
--

LOCK TABLES `bien_the_san_pham` WRITE;
/*!40000 ALTER TABLE `bien_the_san_pham` DISABLE KEYS */;
INSERT INTO `bien_the_san_pham` VALUES (1,2,1,1,12000.00,11000.00,'test',50.00,'12',_binary ''),(2,2,2,1,200000.00,190000.00,NULL,50.00,'50',_binary ''),(3,2,3,1,20000.00,19000.00,NULL,15.00,'15',_binary ''),(4,2,1,2,8000.00,7500.00,NULL,8.00,'8',_binary ''),(5,3,1,1,12000.00,15000.00,NULL,5.00,'5',_binary '');
/*!40000 ALTER TABLE `bien_the_san_pham` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chi_tiet_don_hang`
--

DROP TABLE IF EXISTS `chi_tiet_don_hang`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chi_tiet_don_hang` (
  `id` int NOT NULL AUTO_INCREMENT,
  `don_hang_id` int NOT NULL,
  `bien_the_san_pham_id` int NOT NULL,
  `so_luong` int NOT NULL,
  `gia_ban` decimal(10,2) NOT NULL,
  `gia_giam` decimal(10,2) DEFAULT '0.00',
  `thanh_tien` decimal(12,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `bien_the_san_pham_id` (`bien_the_san_pham_id`),
  KEY `IX_chi_tiet_don_hang_don_hang` (`don_hang_id`),
  CONSTRAINT `chi_tiet_don_hang_ibfk_1` FOREIGN KEY (`don_hang_id`) REFERENCES `don_hang` (`id`),
  CONSTRAINT `chi_tiet_don_hang_ibfk_2` FOREIGN KEY (`bien_the_san_pham_id`) REFERENCES `bien_the_san_pham` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chi_tiet_don_hang`
--

LOCK TABLES `chi_tiet_don_hang` WRITE;
/*!40000 ALTER TABLE `chi_tiet_don_hang` DISABLE KEYS */;
INSERT INTO `chi_tiet_don_hang` VALUES (1,1,1,10,12000.00,NULL,120000.00),(2,2,1,2,12000.00,NULL,24000.00),(3,3,1,2,12000.00,600.00,22800.00),(4,4,1,1,12000.00,600.00,11400.00),(5,5,1,1,12000.00,600.00,11400.00),(6,6,1,1,12000.00,600.00,11400.00),(7,7,1,1,12000.00,600.00,11400.00),(8,8,1,1,12000.00,0.00,12000.00),(9,9,1,1,12000.00,600.00,11400.00);
/*!40000 ALTER TABLE `chi_tiet_don_hang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `danh_gia`
--

DROP TABLE IF EXISTS `danh_gia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `danh_gia` (
  `id` int NOT NULL AUTO_INCREMENT,
  `san_pham_id` int NOT NULL,
  `nguoi_dung_id` int NOT NULL,
  `don_hang_id` int DEFAULT NULL,
  `diem_danh_gia` int DEFAULT NULL,
  `noi_dung_danh_gia` varchar(1000) DEFAULT NULL,
  `ngay_danh_gia` datetime DEFAULT CURRENT_TIMESTAMP,
  `trang_thai` bit(1) DEFAULT b'1',
  PRIMARY KEY (`id`),
  KEY `san_pham_id` (`san_pham_id`),
  KEY `nguoi_dung_id` (`nguoi_dung_id`),
  KEY `don_hang_id` (`don_hang_id`),
  CONSTRAINT `danh_gia_ibfk_1` FOREIGN KEY (`san_pham_id`) REFERENCES `san_pham` (`id`),
  CONSTRAINT `danh_gia_ibfk_2` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`),
  CONSTRAINT `danh_gia_ibfk_3` FOREIGN KEY (`don_hang_id`) REFERENCES `don_hang` (`id`),
  CONSTRAINT `danh_gia_chk_1` CHECK ((`diem_danh_gia` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `danh_gia`
--

LOCK TABLES `danh_gia` WRITE;
/*!40000 ALTER TABLE `danh_gia` DISABLE KEYS */;
INSERT INTO `danh_gia` VALUES (1,2,1,NULL,4,'tốt','2025-06-26 06:29:14',_binary '');
/*!40000 ALTER TABLE `danh_gia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `danh_muc`
--

DROP TABLE IF EXISTS `danh_muc`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `danh_muc` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ten_danh_muc` varchar(100) NOT NULL,
  `mo_ta` varchar(500) DEFAULT NULL,
  `trang_thai` bit(1) DEFAULT b'1',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `danh_muc`
--

LOCK TABLES `danh_muc` WRITE;
/*!40000 ALTER TABLE `danh_muc` DISABLE KEYS */;
INSERT INTO `danh_muc` VALUES (1,'nước tăng lực 2','test',_binary '');
/*!40000 ALTER TABLE `danh_muc` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `danh_sach_ua_thich`
--

DROP TABLE IF EXISTS `danh_sach_ua_thich`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `danh_sach_ua_thich` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` int NOT NULL,
  `san_pham_id` int NOT NULL,
  `ngay_them` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nguoi_dung_id` (`nguoi_dung_id`,`san_pham_id`),
  KEY `san_pham_id` (`san_pham_id`),
  CONSTRAINT `danh_sach_ua_thich_ibfk_1` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`),
  CONSTRAINT `danh_sach_ua_thich_ibfk_2` FOREIGN KEY (`san_pham_id`) REFERENCES `san_pham` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `danh_sach_ua_thich`
--

LOCK TABLES `danh_sach_ua_thich` WRITE;
/*!40000 ALTER TABLE `danh_sach_ua_thich` DISABLE KEYS */;
INSERT INTO `danh_sach_ua_thich` VALUES (4,1,2,'2025-07-03 21:20:10');
/*!40000 ALTER TABLE `danh_sach_ua_thich` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dia_chi`
--

DROP TABLE IF EXISTS `dia_chi`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dia_chi` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` int DEFAULT NULL,
  `ten_nguoi_nhan` varchar(100) DEFAULT NULL,
  `so_dien_thoai` varchar(15) DEFAULT NULL,
  `dia_chi_chi_tiet` varchar(500) DEFAULT NULL,
  `phuong_xa` varchar(100) DEFAULT NULL,
  `quan_huyen` varchar(100) DEFAULT NULL,
  `tinh_thanh` varchar(100) DEFAULT NULL,
  `la_dia_chi_mac_dinh` bit(1) DEFAULT b'0',
  PRIMARY KEY (`id`),
  KEY `nguoi_dung_id` (`nguoi_dung_id`),
  CONSTRAINT `dia_chi_ibfk_1` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dia_chi`
--

LOCK TABLES `dia_chi` WRITE;
/*!40000 ALTER TABLE `dia_chi` DISABLE KEYS */;
INSERT INTO `dia_chi` VALUES (1,1,'nva','0155587955','test','Phường Quang Trung','24','2',_binary ''),(2,1,'nva','0155587955','test2','Xã Đức Hạnh','Huyện Bảo Lâm','Tỉnh Cao Bằng',_binary '\0');
/*!40000 ALTER TABLE `dia_chi` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `don_hang`
--

DROP TABLE IF EXISTS `don_hang`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `don_hang` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ma_don_hang` varchar(50) NOT NULL,
  `nguoi_dung_id` int NOT NULL,
  `dia_chi_giao_hang_id` int DEFAULT NULL,
  `tong_tien` decimal(12,2) NOT NULL,
  `tien_giam_gia` decimal(10,2) DEFAULT '0.00',
  `phi_van_chuyen` decimal(10,2) DEFAULT '0.00',
  `tong_thanh_toan` decimal(12,2) NOT NULL,
  `trang_thai_don_hang` int DEFAULT '1',
  `phuong_thuc_thanh_toan` int DEFAULT NULL COMMENT '1: COD, 2: VNPay, 3: MoMo, 4: Banking',
  `trang_thai_thanh_toan` int DEFAULT '0',
  `ghi_chu` varchar(500) DEFAULT NULL,
  `ngay_dat_hang` datetime DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Thời gian cập nhật đơn hàng',
  `ngay_giao_hang` datetime DEFAULT NULL,
  `ly_do_huy` text COMMENT 'Lý do khách hàng hủy đơn',
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_don_hang` (`ma_don_hang`),
  KEY `dia_chi_giao_hang_id` (`dia_chi_giao_hang_id`),
  KEY `IX_don_hang_nguoi_dung` (`nguoi_dung_id`),
  CONSTRAINT `don_hang_ibfk_1` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`),
  CONSTRAINT `don_hang_ibfk_2` FOREIGN KEY (`dia_chi_giao_hang_id`) REFERENCES `dia_chi` (`id`),
  CONSTRAINT `CHK_phuong_thuc_thanh_toan` CHECK ((`phuong_thuc_thanh_toan` in (1,2,3,4)))
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `don_hang`
--

LOCK TABLES `don_hang` WRITE;
/*!40000 ALTER TABLE `don_hang` DISABLE KEYS */;
INSERT INTO `don_hang` VALUES (1,'DH1750776135391457',1,1,114000.00,0.00,30000.00,144000.00,5,1,0,'giao nhanh','2025-06-24 21:42:15','2025-06-24 15:13:18',NULL,NULL),(2,'DH1750777150861741',1,1,22800.00,0.00,30000.00,52800.00,5,1,0,NULL,'2025-06-24 21:59:10','2025-06-24 15:16:13',NULL,'Không còn nhu cầu sử dụng (Ghi chú: 0)'),(3,'DH1750780737380566',1,1,24000.00,1200.00,30000.00,52800.00,1,1,0,NULL,'2025-06-24 22:58:57','2025-06-24 15:58:57',NULL,NULL),(4,'DH1750782085942408',1,1,12000.00,600.00,30000.00,41400.00,2,1,0,NULL,'2025-06-24 23:21:25','2025-06-25 05:40:29',NULL,NULL),(5,'DH1750784886019105',1,1,12000.00,600.00,30000.00,41400.00,3,1,0,NULL,'2025-06-25 00:08:06','2025-06-25 05:41:38',NULL,NULL),(6,'DH1750820153945154',1,1,12000.00,600.00,30000.00,41400.00,4,1,0,NULL,'2025-06-25 09:55:53','2025-06-25 05:41:33',NULL,NULL),(7,'DH1750890145764915',1,1,12000.00,600.00,30000.00,41400.00,1,1,0,NULL,'2025-06-26 05:22:25','2025-06-25 22:22:25',NULL,NULL),(8,'DH1751430186820407',1,1,12000.00,0.00,30000.00,42000.00,1,1,0,NULL,'2025-07-02 11:23:06','2025-07-02 04:23:06',NULL,NULL),(9,'DH1751855037495130',1,1,12000.00,600.00,30000.00,41400.00,1,1,0,NULL,'2025-07-07 09:23:57','2025-07-07 02:23:57',NULL,NULL);
/*!40000 ALTER TABLE `don_hang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `don_vi_ban`
--

DROP TABLE IF EXISTS `don_vi_ban`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `don_vi_ban` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ten_don_vi` varchar(50) NOT NULL,
  `so_luong_quy_doi` int NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `don_vi_ban`
--

LOCK TABLES `don_vi_ban` WRITE;
/*!40000 ALTER TABLE `don_vi_ban` DISABLE KEYS */;
INSERT INTO `don_vi_ban` VALUES (1,'lẻ',1),(2,'thùng',24),(3,'lốc',6);
/*!40000 ALTER TABLE `don_vi_ban` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gio_hang`
--

DROP TABLE IF EXISTS `gio_hang`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `gio_hang` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` int NOT NULL,
  `bien_the_san_pham_id` int NOT NULL,
  `so_luong` int NOT NULL,
  `ngay_them` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nguoi_dung_id` (`nguoi_dung_id`,`bien_the_san_pham_id`),
  KEY `bien_the_san_pham_id` (`bien_the_san_pham_id`),
  KEY `IX_gio_hang_nguoi_dung` (`nguoi_dung_id`),
  CONSTRAINT `gio_hang_ibfk_1` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`),
  CONSTRAINT `gio_hang_ibfk_2` FOREIGN KEY (`bien_the_san_pham_id`) REFERENCES `bien_the_san_pham` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gio_hang`
--

LOCK TABLES `gio_hang` WRITE;
/*!40000 ALTER TABLE `gio_hang` DISABLE KEYS */;
INSERT INTO `gio_hang` VALUES (20,1,1,5,'2025-07-07 14:55:40');
/*!40000 ALTER TABLE `gio_hang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `hinh_san_pham`
--

DROP TABLE IF EXISTS `hinh_san_pham`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `hinh_san_pham` (
  `id` int NOT NULL AUTO_INCREMENT,
  `san_pham_id` int NOT NULL,
  `duong_dan_hinh` varchar(500) NOT NULL,
  `ten_hinh` varchar(200) DEFAULT NULL,
  `la_hinh_chinh` bit(1) DEFAULT b'0',
  `thu_tu_hien_thi` int DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `san_pham_id` (`san_pham_id`),
  CONSTRAINT `hinh_san_pham_ibfk_1` FOREIGN KEY (`san_pham_id`) REFERENCES `san_pham` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `hinh_san_pham`
--

LOCK TABLES `hinh_san_pham` WRITE;
/*!40000 ALTER TABLE `hinh_san_pham` DISABLE KEYS */;
INSERT INTO `hinh_san_pham` VALUES (9,2,'/uploads/products/product-1751556010871-306122134.jpg','product-1746589777149-210944587',_binary '\0',3),(10,2,'/uploads/products/product-1751555331539-504070511.jpg','default-product.jpg',_binary '',1),(11,2,'/uploads/products/product-1751555339396-951571442.jpg','product-1746639153246-621624407.jpg',_binary '\0',2),(12,3,'/uploads/products/product-1751871059618-886738419.jpg','download (1).jpg',_binary '\0',1);
/*!40000 ALTER TABLE `hinh_san_pham` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ho_tro`
--

DROP TABLE IF EXISTS `ho_tro`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ho_tro` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` int DEFAULT NULL,
  `tieu_de` varchar(200) NOT NULL,
  `noi_dung` varchar(2000) NOT NULL,
  `loai_ho_tro` int DEFAULT NULL,
  `trang_thai` int DEFAULT '1',
  `nguoi_xu_ly_id` int DEFAULT NULL,
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  `ngay_xu_ly` datetime DEFAULT NULL,
  `phan_hoi_nhan_vien` varchar(2000) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `nguoi_dung_id` (`nguoi_dung_id`),
  KEY `nguoi_xu_ly_id` (`nguoi_xu_ly_id`),
  CONSTRAINT `ho_tro_ibfk_1` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`),
  CONSTRAINT `ho_tro_ibfk_2` FOREIGN KEY (`nguoi_xu_ly_id`) REFERENCES `nguoi_dung` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ho_tro`
--

LOCK TABLES `ho_tro` WRITE;
/*!40000 ALTER TABLE `ho_tro` DISABLE KEYS */;
INSERT INTO `ho_tro` VALUES (1,1,'test1','demodemodemodemodemodemodemodemo',1,3,2,'2025-06-25 05:38:37','2025-06-26 04:19:54','ttttttt');
/*!40000 ALTER TABLE `ho_tro` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kho_hang`
--

DROP TABLE IF EXISTS `kho_hang`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `kho_hang` (
  `id` int NOT NULL AUTO_INCREMENT,
  `bien_the_san_pham_id` int NOT NULL,
  `so_luong_ton_kho` int DEFAULT '0',
  `so_luong_da_ban` int DEFAULT '0',
  `so_luong_toi_thieu` int DEFAULT '10',
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `bien_the_san_pham_id` (`bien_the_san_pham_id`),
  CONSTRAINT `kho_hang_ibfk_1` FOREIGN KEY (`bien_the_san_pham_id`) REFERENCES `bien_the_san_pham` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kho_hang`
--

LOCK TABLES `kho_hang` WRITE;
/*!40000 ALTER TABLE `kho_hang` DISABLE KEYS */;
INSERT INTO `kho_hang` VALUES (1,1,5000,1000,50,'2025-07-07 00:47:36'),(2,2,200,0,10,'2025-07-07 00:47:14'),(3,3,150,0,10,'2025-07-06 22:58:13'),(4,4,150,0,10,'2025-07-06 22:59:40'),(5,5,150,0,10,'2025-07-06 23:28:36');
/*!40000 ALTER TABLE `kho_hang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `khuyen_mai`
--

DROP TABLE IF EXISTS `khuyen_mai`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `khuyen_mai` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ten_khuyen_mai` varchar(200) NOT NULL,
  `gia_tri_giam` decimal(10,2) NOT NULL COMMENT 'Giá trị giảm theo %',
  `ngay_bat_dau` datetime NOT NULL,
  `ngay_ket_thuc` datetime NOT NULL,
  `trang_thai` bit(1) DEFAULT b'1' COMMENT '1: Hoạt động, 0: Đã xóa',
  `ngay_tao` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `khuyen_mai`
--

LOCK TABLES `khuyen_mai` WRITE;
/*!40000 ALTER TABLE `khuyen_mai` DISABLE KEYS */;
INSERT INTO `khuyen_mai` VALUES (1,'test',10.00,'2025-06-23 13:02:00','2025-06-30 13:02:00',_binary '\0','2025-06-23 06:02:50','2025-06-23 06:09:30'),(2,'test',5.00,'2025-06-23 13:09:00','2025-06-30 13:09:00',_binary '\0','2025-06-23 06:09:53','2025-07-02 04:36:13'),(3,'thứ 5 ',6.00,'2025-07-03 01:38:00','2025-07-31 01:38:00',_binary '\0','2025-07-03 08:38:31','2025-07-11 22:16:16'),(4,'test100',10.00,'2025-07-07 07:01:00','2025-07-31 07:01:00',_binary '','2025-07-07 07:01:56','2025-07-07 07:05:56');
/*!40000 ALTER TABLE `khuyen_mai` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `khuyen_mai_san_pham`
--

DROP TABLE IF EXISTS `khuyen_mai_san_pham`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `khuyen_mai_san_pham` (
  `id` int NOT NULL AUTO_INCREMENT,
  `khuyen_mai_id` int NOT NULL,
  `bien_the_san_pham_id` int NOT NULL,
  `trang_thai` bit(1) DEFAULT b'1',
  `ngay_tao` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_promotion_product` (`khuyen_mai_id`,`bien_the_san_pham_id`),
  KEY `bien_the_san_pham_id` (`bien_the_san_pham_id`),
  CONSTRAINT `khuyen_mai_san_pham_ibfk_1` FOREIGN KEY (`khuyen_mai_id`) REFERENCES `khuyen_mai` (`id`) ON DELETE CASCADE,
  CONSTRAINT `khuyen_mai_san_pham_ibfk_2` FOREIGN KEY (`bien_the_san_pham_id`) REFERENCES `bien_the_san_pham` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `khuyen_mai_san_pham`
--

LOCK TABLES `khuyen_mai_san_pham` WRITE;
/*!40000 ALTER TABLE `khuyen_mai_san_pham` DISABLE KEYS */;
INSERT INTO `khuyen_mai_san_pham` VALUES (1,2,1,_binary '','2025-06-23 06:09:53'),(7,4,4,_binary '','2025-07-07 07:05:56'),(8,4,3,_binary '','2025-07-07 07:05:56'),(9,4,2,_binary '','2025-07-07 07:05:56'),(10,4,1,_binary '','2025-07-07 07:05:56'),(12,3,4,_binary '','2025-07-07 07:25:53'),(13,3,2,_binary '','2025-07-07 07:25:53'),(14,3,3,_binary '','2025-07-07 07:25:53'),(15,3,1,_binary '','2025-07-07 07:25:53');
/*!40000 ALTER TABLE `khuyen_mai_san_pham` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lich_su_kho_hang`
--

DROP TABLE IF EXISTS `lich_su_kho_hang`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lich_su_kho_hang` (
  `id` int NOT NULL AUTO_INCREMENT,
  `bien_the_san_pham_id` int NOT NULL,
  `loai` enum('nhap','xuat') NOT NULL,
  `so_luong` int NOT NULL,
  `ghi_chu` varchar(500) DEFAULT NULL,
  `nguoi_thuc_hien` int DEFAULT NULL,
  `ngay_thuc_hien` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `bien_the_san_pham_id` (`bien_the_san_pham_id`),
  KEY `nguoi_thuc_hien` (`nguoi_thuc_hien`),
  CONSTRAINT `lich_su_kho_hang_ibfk_1` FOREIGN KEY (`bien_the_san_pham_id`) REFERENCES `bien_the_san_pham` (`id`),
  CONSTRAINT `lich_su_kho_hang_ibfk_2` FOREIGN KEY (`nguoi_thuc_hien`) REFERENCES `nguoi_dung` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lich_su_kho_hang`
--

LOCK TABLES `lich_su_kho_hang` WRITE;
/*!40000 ALTER TABLE `lich_su_kho_hang` DISABLE KEYS */;
INSERT INTO `lich_su_kho_hang` VALUES (1,1,'nhap',1000,'nhập thêm',3,'2025-06-23 09:28:50'),(2,2,'nhap',100,'',3,'2025-07-07 00:47:14'),(3,1,'xuat',1000,'',3,'2025-07-07 00:47:36');
/*!40000 ALTER TABLE `lich_su_kho_hang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nguoi_dung`
--

DROP TABLE IF EXISTS `nguoi_dung`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nguoi_dung` (
  `id` int NOT NULL AUTO_INCREMENT,
  `mat_khau` varchar(255) NOT NULL,
  `ho_ten` varchar(100) NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  `so_dien_thoai` varchar(15) DEFAULT NULL,
  `loai_nguoi_dung` int NOT NULL,
  `trang_thai` bit(1) DEFAULT b'1',
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `la_khach_hang_vip` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nguoi_dung`
--

LOCK TABLES `nguoi_dung` WRITE;
/*!40000 ALTER TABLE `nguoi_dung` DISABLE KEYS */;
INSERT INTO `nguoi_dung` VALUES (1,'$2b$10$t.4MHAnZ9zfWgTdW0ndKBucQSq9Psv.a/aTkf/C0dXz5EAGOnN0PW','nva','nva@gmail.com','0155587955',3,_binary '','2025-06-23 03:40:39','2025-06-23 17:20:03',0),(2,'$2b$10$Sy5IZdmwTZQwxt2eMUa2LOwGHZcCnhGUnQPaAWO0P4gYf.Glj/Syi','nvb','nvb@gmail.com','1584665555',2,_binary '','2025-06-23 03:44:06','2025-06-23 17:42:00',0),(3,'$2b$10$qG.hknRyEf40vvGspHziM.harFkh/H106xlGgsNdMrbQCvLWbwsju','nvc','nvc@gmail.com','1234567895',1,_binary '','2025-06-23 03:44:37','2025-06-23 17:42:14',0);
/*!40000 ALTER TABLE `nguoi_dung` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `san_pham`
--

DROP TABLE IF EXISTS `san_pham`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `san_pham` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ten_san_pham` varchar(200) NOT NULL,
  `mo_ta` varchar(1000) DEFAULT NULL,
  `danh_muc_id` int DEFAULT NULL,
  `thuong_hieu` varchar(100) DEFAULT NULL,
  `dung_tich` int DEFAULT NULL,
  `trang_thai` bit(1) DEFAULT b'1',
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  `nha_cung_cap` varchar(100) DEFAULT NULL,
  `nha_san_xuat` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `IX_san_pham_danh_muc` (`danh_muc_id`),
  CONSTRAINT `san_pham_ibfk_1` FOREIGN KEY (`danh_muc_id`) REFERENCES `danh_muc` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `san_pham`
--

LOCK TABLES `san_pham` WRITE;
/*!40000 ALTER TABLE `san_pham` DISABLE KEYS */;
INSERT INTO `san_pham` VALUES (2,'test','test',1,'test',500,_binary '','2025-06-23 08:21:02','test','test'),(3,'test2','testt',1,'testt',500,_binary '','2025-07-06 22:23:47','testt','testt');
/*!40000 ALTER TABLE `san_pham` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tai_khoan_ghi_chu`
--

DROP TABLE IF EXISTS `tai_khoan_ghi_chu`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tai_khoan_ghi_chu` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` int NOT NULL,
  `hanh_dong` varchar(50) NOT NULL,
  `ly_do` text,
  `nguoi_thuc_hien` varchar(100) DEFAULT NULL,
  `ngay_tao` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `nguoi_dung_id` (`nguoi_dung_id`),
  CONSTRAINT `tai_khoan_ghi_chu_ibfk_1` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tai_khoan_ghi_chu`
--

LOCK TABLES `tai_khoan_ghi_chu` WRITE;
/*!40000 ALTER TABLE `tai_khoan_ghi_chu` DISABLE KEYS */;
INSERT INTO `tai_khoan_ghi_chu` VALUES (1,3,'CANH_BAO','a','Admin','2025-06-23 09:04:21'),(2,3,'DOI_MAT_KHAU','Mật khẩu đã được thay đổi','Admin','2025-06-23 10:18:03'),(3,1,'MO_KHOA_TAI_KHOAN','Tài khoản đã được mở khóa','Admin','2025-06-23 10:20:03');
/*!40000 ALTER TABLE `tai_khoan_ghi_chu` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tai_khoan_khoa`
--

DROP TABLE IF EXISTS `tai_khoan_khoa`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tai_khoan_khoa` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` int NOT NULL,
  `ly_do_khoa` text NOT NULL,
  `nguoi_thuc_hien` varchar(100) DEFAULT 'Admin',
  `ngay_khoa` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `trang_thai` enum('ACTIVE','RESOLVED') DEFAULT 'ACTIVE',
  `ghi_chu` text,
  PRIMARY KEY (`id`),
  KEY `nguoi_dung_id` (`nguoi_dung_id`),
  CONSTRAINT `tai_khoan_khoa_ibfk_1` FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tai_khoan_khoa`
--

LOCK TABLES `tai_khoan_khoa` WRITE;
/*!40000 ALTER TABLE `tai_khoan_khoa` DISABLE KEYS */;
INSERT INTO `tai_khoan_khoa` VALUES (1,1,'lỗi','Admin','2025-06-23 10:19:57','RESOLVED','Tài khoản đã được mở khóa');
/*!40000 ALTER TABLE `tai_khoan_khoa` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vat_lieu`
--

DROP TABLE IF EXISTS `vat_lieu`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vat_lieu` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ten_vat_lieu` varchar(50) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vat_lieu`
--

LOCK TABLES `vat_lieu` WRITE;
/*!40000 ALTER TABLE `vat_lieu` DISABLE KEYS */;
INSERT INTO `vat_lieu` VALUES (1,'thiếc'),(2,'nhựa'),(3,'thủy tinh'),(4,'khác');
/*!40000 ALTER TABLE `vat_lieu` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-07-12 13:38:15
