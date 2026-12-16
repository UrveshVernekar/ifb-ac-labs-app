-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: lab_db
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `lab_db`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `lab_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `lab_db`;

--
-- Table structure for table `app_sequence`
--

DROP TABLE IF EXISTS `app_sequence`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_sequence` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `lab_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `prefix` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `current_val` int unsigned NOT NULL DEFAULT '0',
  `fiscal_date` date NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_seq` (`lab_code`,`prefix`,`fiscal_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `app_sequence`
--

LOCK TABLES `app_sequence` WRITE;
/*!40000 ALTER TABLE `app_sequence` DISABLE KEYS */;
/*!40000 ALTER TABLE `app_sequence` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_log`
--

DROP TABLE IF EXISTS `audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_log` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned DEFAULT NULL,
  `user_id` bigint unsigned NOT NULL,
  `action_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_id` bigint unsigned NOT NULL,
  `reference_no` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `action_details` json DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_lookup` (`lab_id`,`entity_name`,`entity_id`),
  KEY `idx_audit_user` (`user_id`,`created_at`),
  CONSTRAINT `fk_al_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_al_user` FOREIGN KEY (`user_id`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_log`
--

LOCK TABLES `audit_log` WRITE;
/*!40000 ALTER TABLE `audit_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `audit_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `data_share_grant`
--

DROP TABLE IF EXISTS `data_share_grant`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `data_share_grant` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `request_id` bigint unsigned NOT NULL,
  `request_item_id` bigint unsigned DEFAULT NULL,
  `shared_with_user_id` bigint unsigned NOT NULL,
  `expires_at` datetime DEFAULT NULL,
  `revoked_at` datetime DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_share_user` (`request_id`,`request_item_id`,`shared_with_user_id`,`active`),
  KEY `fk_dsg_item` (`request_item_id`),
  KEY `fk_dsg_user` (`shared_with_user_id`),
  CONSTRAINT `fk_dsg_item` FOREIGN KEY (`request_item_id`) REFERENCES `test_request_item` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_dsg_req` FOREIGN KEY (`request_id`) REFERENCES `test_request` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_dsg_user` FOREIGN KEY (`shared_with_user_id`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `data_share_grant`
--

LOCK TABLES `data_share_grant` WRITE;
/*!40000 ALTER TABLE `data_share_grant` DISABLE KEYS */;
/*!40000 ALTER TABLE `data_share_grant` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `facility_capability`
--

DROP TABLE IF EXISTS `facility_capability`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `facility_capability` (
  `facility_id` bigint unsigned NOT NULL,
  `test_id` bigint unsigned NOT NULL,
  `is_preferred` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  PRIMARY KEY (`facility_id`,`test_id`),
  KEY `idx_test_facility` (`test_id`,`facility_id`),
  CONSTRAINT `fk_fc_facility` FOREIGN KEY (`facility_id`) REFERENCES `lab_facility` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_fc_test` FOREIGN KEY (`test_id`) REFERENCES `test_master` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `facility_capability`
--

LOCK TABLES `facility_capability` WRITE;
/*!40000 ALTER TABLE `facility_capability` DISABLE KEYS */;
INSERT INTO `facility_capability` VALUES (1,1,1,'2026-11-21 12:05:02',1),(1,2,1,'2026-11-21 12:05:02',1),(1,3,1,'2026-11-21 12:05:02',1),(1,4,1,'2026-11-21 12:05:02',1),(1,5,1,'2026-11-21 12:05:02',1),(1,6,1,'2026-11-21 12:05:02',1),(1,7,1,'2026-11-21 12:05:02',1),(1,8,1,'2026-11-21 12:05:02',1),(1,26,0,'2026-11-21 12:05:02',1),(1,27,0,'2026-11-21 12:05:02',1),(1,28,0,'2026-11-21 12:05:02',1),(1,29,0,'2026-11-21 12:05:02',1),(1,30,0,'2026-11-21 12:05:02',1),(1,31,0,'2026-11-21 12:05:02',1),(1,32,0,'2026-11-21 12:05:02',1),(1,33,0,'2026-11-21 12:05:02',1),(1,34,0,'2026-11-21 12:05:02',1),(1,35,0,'2026-11-21 12:05:02',1),(1,36,0,'2026-11-21 12:05:02',1),(1,37,0,'2026-11-21 12:05:02',1),(1,38,0,'2026-11-21 12:05:02',1),(1,39,0,'2026-11-21 12:05:02',1),(1,40,0,'2026-11-21 12:05:02',1),(1,41,0,'2026-11-21 12:05:02',1),(1,42,0,'2026-11-21 12:05:02',1),(1,43,0,'2026-11-21 12:05:02',1),(1,44,0,'2026-11-21 12:05:02',1),(1,50,0,'2026-11-21 12:05:02',1),(1,52,0,'2026-11-21 12:05:02',1),(1,53,0,'2026-11-21 12:05:02',1),(1,54,0,'2026-11-21 12:05:02',1),(1,55,0,'2026-11-21 12:05:02',1),(2,1,0,'2026-11-21 12:05:02',1),(2,2,0,'2026-11-21 12:05:02',1),(2,3,0,'2026-11-21 12:05:02',1),(2,4,0,'2026-11-21 12:05:02',1),(2,5,0,'2026-11-21 12:05:02',1),(2,6,0,'2026-11-21 12:05:02',1),(2,7,0,'2026-11-21 12:05:02',1),(2,8,0,'2026-11-21 12:05:02',1),(2,9,1,'2026-11-21 12:05:02',1),(2,10,1,'2026-11-21 12:05:02',1),(2,11,1,'2026-11-21 12:05:02',1),(2,12,1,'2026-11-21 12:05:02',1),(2,13,1,'2026-11-21 12:05:02',1),(2,14,1,'2026-11-21 12:05:02',1),(2,15,1,'2026-11-21 12:05:02',1),(2,16,1,'2026-11-21 12:05:02',1),(2,17,1,'2026-11-21 12:05:02',1),(2,18,1,'2026-11-21 12:05:02',1),(2,19,1,'2026-11-21 12:05:02',1),(2,20,1,'2026-11-21 12:05:02',1),(2,21,1,'2026-11-21 12:05:02',1),(2,22,1,'2026-11-21 12:05:02',1),(2,23,1,'2026-11-21 12:05:02',1),(2,24,1,'2026-11-21 12:05:02',1),(2,25,1,'2026-11-21 12:05:02',1),(2,26,1,'2026-11-21 12:05:02',1),(2,27,1,'2026-11-21 12:05:02',1),(2,28,1,'2026-11-21 12:05:02',1),(2,29,1,'2026-11-21 12:05:02',1),(2,30,1,'2026-11-21 12:05:02',1),(2,31,1,'2026-11-21 12:05:02',1),(2,32,1,'2026-11-21 12:05:02',1),(2,33,1,'2026-11-21 12:05:02',1),(2,34,1,'2026-11-21 12:05:02',1),(2,35,1,'2026-11-21 12:05:02',1),(2,36,1,'2026-11-21 12:05:02',1),(2,37,1,'2026-11-21 12:05:02',1),(2,38,1,'2026-11-21 12:05:02',1),(2,39,1,'2026-11-21 12:05:02',1),(2,40,1,'2026-11-21 12:05:02',1),(2,41,1,'2026-11-21 12:05:02',1),(2,42,1,'2026-11-21 12:05:02',1),(2,43,1,'2026-11-21 12:05:02',1),(2,44,1,'2026-11-21 12:05:02',1),(2,45,1,'2026-11-21 12:05:02',1),(2,46,1,'2026-11-21 12:05:02',1),(2,47,1,'2026-11-21 12:05:02',1),(2,48,1,'2026-11-21 12:05:02',1),(2,49,1,'2026-11-21 12:05:02',1),(2,50,1,'2026-11-21 12:05:02',1),(2,51,1,'2026-11-21 12:05:02',1),(2,52,1,'2026-11-21 12:05:02',1),(2,53,1,'2026-11-21 12:05:02',1),(2,54,1,'2026-11-21 12:05:02',1),(2,55,1,'2026-11-21 12:05:02',1),(3,9,1,'2026-11-21 12:05:02',1),(3,10,1,'2026-11-21 12:05:02',1),(3,11,1,'2026-11-21 12:05:02',1),(3,12,1,'2026-11-21 12:05:02',1),(3,13,1,'2026-11-21 12:05:02',1),(3,14,1,'2026-11-21 12:05:02',1),(3,15,1,'2026-11-21 12:05:02',1),(3,16,1,'2026-11-21 12:05:02',1),(3,17,1,'2026-11-21 12:05:02',1),(3,18,1,'2026-11-21 12:05:02',1),(3,19,1,'2026-11-21 12:05:02',1),(3,20,1,'2026-11-21 12:05:02',1),(3,21,1,'2026-11-21 12:05:02',1),(3,22,1,'2026-11-21 12:05:02',1),(3,23,1,'2026-11-21 12:05:02',1),(3,24,1,'2026-11-21 12:05:02',1),(3,25,1,'2026-11-21 12:05:02',1),(3,26,1,'2026-11-21 12:05:02',1),(3,27,1,'2026-11-21 12:05:02',1),(3,28,1,'2026-11-21 12:05:02',1),(3,29,1,'2026-11-21 12:05:02',1),(3,30,1,'2026-11-21 12:05:02',1),(3,31,1,'2026-11-21 12:05:02',1),(3,32,1,'2026-11-21 12:05:02',1),(3,33,1,'2026-11-21 12:05:02',1),(3,34,1,'2026-11-21 12:05:02',1),(3,35,1,'2026-11-21 12:05:02',1),(3,36,1,'2026-11-21 12:05:02',1),(3,37,1,'2026-11-21 12:05:02',1),(3,38,1,'2026-11-21 12:05:02',1),(3,39,1,'2026-11-21 12:05:02',1),(3,40,1,'2026-11-21 12:05:02',1),(3,41,1,'2026-11-21 12:05:02',1),(3,42,1,'2026-11-21 12:05:02',1),(3,43,1,'2026-11-21 12:05:02',1),(3,44,1,'2026-11-21 12:05:02',1),(3,45,1,'2026-11-21 12:05:02',1),(3,46,1,'2026-11-21 12:05:02',1),(3,47,1,'2026-11-21 12:05:02',1),(3,48,1,'2026-11-21 12:05:02',1),(3,49,1,'2026-11-21 12:05:02',1),(3,50,1,'2026-11-21 12:05:02',1),(3,51,1,'2026-11-21 12:05:02',1),(3,52,1,'2026-11-21 12:05:02',1),(3,53,1,'2026-11-21 12:05:02',1),(3,54,1,'2026-11-21 12:05:02',1),(3,55,1,'2026-11-21 12:05:02',1);
/*!40000 ALTER TABLE `facility_capability` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inspection_attachment`
--

DROP TABLE IF EXISTS `inspection_attachment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inspection_attachment` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `report_id` bigint unsigned NOT NULL,
  `checkpoint_id` int unsigned DEFAULT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_insp_photo` (`report_id`,`checkpoint_id`,`active`),
  KEY `fk_ia_cp` (`checkpoint_id`),
  CONSTRAINT `fk_ia_cp` FOREIGN KEY (`checkpoint_id`) REFERENCES `inspection_checkpoint_master` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_ia_rep` FOREIGN KEY (`report_id`) REFERENCES `inspection_report` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inspection_attachment`
--

LOCK TABLES `inspection_attachment` WRITE;
/*!40000 ALTER TABLE `inspection_attachment` DISABLE KEYS */;
/*!40000 ALTER TABLE `inspection_attachment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inspection_checkpoint_master`
--

DROP TABLE IF EXISTS `inspection_checkpoint_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inspection_checkpoint_master` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `unit_scope` enum('IDU','ODU','COMMON') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IDU',
  `sequence_no` smallint unsigned NOT NULL,
  `checkpoint_text` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `photo_required` tinyint(1) NOT NULL DEFAULT '0',
  `is_auto_filled` tinyint(1) NOT NULL DEFAULT '0',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_scope_seq` (`unit_scope`,`sequence_no`,`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inspection_checkpoint_master`
--

LOCK TABLES `inspection_checkpoint_master` WRITE;
/*!40000 ALTER TABLE `inspection_checkpoint_master` DISABLE KEYS */;
INSERT INTO `inspection_checkpoint_master` VALUES (1,'IDU',1,'Model Name & Sr. No',1,1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(2,'IDU',2,'Aesthetic Inspection (carton box, labels, accessories)',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(3,'IDU',3,'EPS Packing',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(4,'IDU',4,'Aesthetic Inspection of IDU (fitment check, scratch, screw, etc)',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(5,'IDU',5,'Labels on IDU (Warning, logo, BEE, rating label, 24°C, barcode)',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(6,'IDU',6,'Front Panel type, Filters, Installation Plate check',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(7,'IDU',7,'PCB Emergency Switch Operation',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(8,'IDU',8,'EPS Bonding on back side of chassis',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(9,'IDU',9,'Evaporator Coil Condition, Sensor Fitment check',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(10,'IDU',10,'Wiring diagram & Part No.',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(11,'IDU',11,'IDU PCB Part No.',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(12,'ODU',1,'Model Name & Sr. No',1,1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(13,'ODU',2,'Aesthetic Inspection (carton box, labels, accessories, I-Kit)',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(14,'ODU',3,'EPS Packing',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(15,'ODU',4,'Aesthetic Inspection of ODU (fitment check, dent, screws, etc)',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(16,'ODU',5,'Labels on ODU (Warning, logo, rating label, R32, barcode)',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(17,'ODU',6,'Condenser Coil Condition',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(18,'ODU',7,'Grommet Fitment, Capillary butyl, grommet location',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(19,'ODU',8,'Wiring diagram & Part No.',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(20,'ODU',9,'ODU PCB Part No.',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(21,'ODU',10,'ODU Motor Part No.',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(22,'ODU',11,'Sensor Fitment, Comp. jacket',1,0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL);
/*!40000 ALTER TABLE `inspection_checkpoint_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inspection_finding`
--

DROP TABLE IF EXISTS `inspection_finding`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inspection_finding` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `report_id` bigint unsigned NOT NULL,
  `checkpoint_id` int unsigned NOT NULL,
  `unit_type` enum('IDU','ODU') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IDU',
  `status` enum('OK','NG','NA') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OK',
  `observed_value` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remarks` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_insp_item` (`report_id`,`checkpoint_id`,`unit_type`,`active`),
  KEY `fk_if_cp` (`checkpoint_id`),
  CONSTRAINT `fk_if_cp` FOREIGN KEY (`checkpoint_id`) REFERENCES `inspection_checkpoint_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_if_rep` FOREIGN KEY (`report_id`) REFERENCES `inspection_report` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inspection_finding`
--

LOCK TABLES `inspection_finding` WRITE;
/*!40000 ALTER TABLE `inspection_finding` DISABLE KEYS */;
/*!40000 ALTER TABLE `inspection_finding` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inspection_report`
--

DROP TABLE IF EXISTS `inspection_report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inspection_report` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `report_no` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `inspection_date` date NOT NULL,
  `shift` enum('Shift A','Shift B','Shift C','General') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Shift A',
  `technician_id` bigint unsigned NOT NULL,
  `submitter_id` bigint unsigned NOT NULL,
  `purpose` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `purpose_other` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `model_id` bigint unsigned NOT NULL,
  `idu_serial` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `odu_serial` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `has_idu` tinyint(1) NOT NULL DEFAULT '1',
  `has_odu` tinyint(1) NOT NULL DEFAULT '1',
  `auto_result` enum('OK','NG') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OK',
  `final_result` enum('OK','NG') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OK',
  `override_reason` text COLLATE utf8mb4_unicode_ci,
  `approved_by` bigint unsigned DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `status` enum('draft','submitted','approved') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_insp_no` (`lab_id`,`report_no`,`active`),
  KEY `idx_insp_status` (`lab_id`,`status`,`active`),
  KEY `fk_ir_model` (`model_id`),
  KEY `fk_ir_tech` (`technician_id`),
  KEY `fk_ir_subm` (`submitter_id`),
  KEY `fk_ir_appr` (`approved_by`),
  CONSTRAINT `fk_ir_appr` FOREIGN KEY (`approved_by`) REFERENCES `user_master` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_ir_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_ir_model` FOREIGN KEY (`model_id`) REFERENCES `product_model` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_ir_subm` FOREIGN KEY (`submitter_id`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_ir_tech` FOREIGN KEY (`technician_id`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inspection_report`
--

LOCK TABLES `inspection_report` WRITE;
/*!40000 ALTER TABLE `inspection_report` DISABLE KEYS */;
/*!40000 ALTER TABLE `inspection_report` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lab_facility`
--

DROP TABLE IF EXISTS `lab_facility`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lab_facility` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `facility_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `facility_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `facility_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Chamber',
  `location_line` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_operational` tinyint(1) NOT NULL DEFAULT '1',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_facility` (`lab_id`,`facility_code`,`active`),
  KEY `idx_fac_status` (`lab_id`,`is_operational`,`active`),
  CONSTRAINT `fk_lf_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lab_facility`
--

LOCK TABLES `lab_facility` WRITE;
/*!40000 ALTER TABLE `lab_facility` DISABLE KEYS */;
INSERT INTO `lab_facility` VALUES (1,1,'K','Kinte Calorimeter','Calorimeter','Calorimeter Bay',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(2,1,'H1','H&C Line 1','Psychrometric Chamber','Psychrometric Bay',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(3,1,'H2','H&C Line 2','Psychrometric Chamber','Psychrometric Bay',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL);
/*!40000 ALTER TABLE `lab_facility` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lab_master`
--

DROP TABLE IF EXISTS `lab_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lab_master` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lab_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `division` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'AC',
  `location` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `incharge_user_id` bigint unsigned DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_code` (`lab_code`,`active`),
  KEY `idx_lab_division` (`division`,`active`),
  KEY `fk_lab_incharge` (`incharge_user_id`),
  CONSTRAINT `fk_lab_incharge` FOREIGN KEY (`incharge_user_id`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lab_master`
--

LOCK TABLES `lab_master` WRITE;
/*!40000 ALTER TABLE `lab_master` DISABLE KEYS */;
INSERT INTO `lab_master` VALUES (1,'DQA','DQA Testing Laboratory','AC','Goa Plant 1',3,'Design Quality Assurance Calorimeter & Psychrometric Chambers',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL);
/*!40000 ALTER TABLE `lab_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lab_setting`
--

DROP TABLE IF EXISTS `lab_setting`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lab_setting` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `work_start_minute` smallint unsigned NOT NULL DEFAULT '480',
  `work_end_minute` smallint unsigned NOT NULL DEFAULT '1200',
  `sunday_off` tinyint(1) NOT NULL DEFAULT '1',
  `cascade_mode` enum('ripple','push') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ripple',
  `auto_accept_prepone` tinyint(1) NOT NULL DEFAULT '1',
  `retention_years` tinyint unsigned NOT NULL DEFAULT '10',
  `mail_cc_incharge` tinyint(1) NOT NULL DEFAULT '1',
  `mail_cc_requestor` tinyint(1) NOT NULL DEFAULT '0',
  `mail_cc_hod` tinyint(1) NOT NULL DEFAULT '0',
  `reapp_logistics` tinyint(1) NOT NULL DEFAULT '0',
  `displaced_owner_approval` tinyint(1) NOT NULL DEFAULT '1',
  `log_reminders` tinyint(1) NOT NULL DEFAULT '1',
  `extend_all` tinyint(1) NOT NULL DEFAULT '1',
  `parallel_both` tinyint(1) NOT NULL DEFAULT '1',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_settings` (`lab_id`,`active`),
  CONSTRAINT `fk_ls_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lab_setting`
--

LOCK TABLES `lab_setting` WRITE;
/*!40000 ALTER TABLE `lab_setting` DISABLE KEYS */;
INSERT INTO `lab_setting` VALUES (1,1,480,1200,1,'ripple',1,10,1,0,0,0,1,1,1,1,1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL);
/*!40000 ALTER TABLE `lab_setting` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lab_user_role`
--

DROP TABLE IF EXISTS `lab_user_role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lab_user_role` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned DEFAULT NULL,
  `user_id` bigint unsigned NOT NULL,
  `role_id` int unsigned NOT NULL,
  `is_primary` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_user_role` (`lab_id`,`user_id`,`role_id`),
  KEY `idx_user_roles` (`user_id`,`lab_id`),
  KEY `fk_lur_role` (`role_id`),
  CONSTRAINT `fk_lur_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_lur_role` FOREIGN KEY (`role_id`) REFERENCES `role_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lur_user` FOREIGN KEY (`user_id`) REFERENCES `user_master` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lab_user_role`
--

LOCK TABLES `lab_user_role` WRITE;
/*!40000 ALTER TABLE `lab_user_role` DISABLE KEYS */;
INSERT INTO `lab_user_role` VALUES (1,NULL,1,1,1,'2026-11-21 12:05:02',1),(2,1,2,2,1,'2026-11-21 12:05:02',1),(3,1,3,3,1,'2026-11-21 12:05:02',1),(4,1,4,3,1,'2026-11-21 12:05:02',1),(5,1,5,4,1,'2026-11-21 12:05:02',1),(6,1,6,7,1,'2026-11-21 12:05:02',1),(7,1,7,5,1,'2026-11-21 12:05:02',1),(8,1,8,6,1,'2026-11-21 12:05:02',1),(9,1,9,8,1,'2026-11-21 12:05:02',1);
/*!40000 ALTER TABLE `lab_user_role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `model_spec_baseline`
--

DROP TABLE IF EXISTS `model_spec_baseline`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `model_spec_baseline` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `model_id` bigint unsigned NOT NULL,
  `param_key` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rated_min` decimal(10,2) DEFAULT NULL,
  `rated_max` decimal(10,2) DEFAULT NULL,
  `baseline_val` decimal(10,2) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_model_param` (`model_id`,`param_key`,`active`),
  CONSTRAINT `fk_msb_model` FOREIGN KEY (`model_id`) REFERENCES `product_model` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `model_spec_baseline`
--

LOCK TABLES `model_spec_baseline` WRITE;
/*!40000 ALTER TABLE `model_spec_baseline` DISABLE KEYS */;
INSERT INTO `model_spec_baseline` VALUES (1,1,'FL',4845.00,NULL,5100.00,1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(2,1,'HL',2420.00,NULL,2550.00,1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(3,1,'PC',NULL,1660.00,1580.00,1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(4,1,'ISEER',3.80,NULL,3.92,1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(5,1,'CSEC',NULL,1060.00,1010.00,1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(6,2,'FL',3325.00,NULL,3500.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(7,2,'HL',1660.00,NULL,1750.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(8,2,'PC',NULL,1120.00,1060.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(9,2,'ISEER',3.80,NULL,3.90,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(10,2,'CSEC',NULL,725.00,690.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(11,3,'FL',6460.00,NULL,6800.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(12,3,'HL',3230.00,NULL,3400.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(13,3,'PC',NULL,1840.00,1750.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(14,3,'ISEER',4.90,NULL,5.02,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(15,3,'CSEC',NULL,1155.00,1100.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(16,4,'FL',4085.00,NULL,4300.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(17,4,'HL',2040.00,NULL,2150.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(18,4,'PC',NULL,1390.00,1320.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(19,4,'ISEER',3.80,NULL,3.86,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(20,4,'CSEC',NULL,895.00,850.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(21,5,'FL',4990.00,NULL,5250.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(22,5,'HL',2470.00,NULL,2600.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(23,5,'PC',NULL,1450.00,1380.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(24,5,'ISEER',5.00,NULL,5.12,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(25,5,'CSEC',NULL,905.00,860.00,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL);
/*!40000 ALTER TABLE `model_spec_baseline` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `model_trend_record`
--

DROP TABLE IF EXISTS `model_trend_record`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `model_trend_record` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `model_id` bigint unsigned NOT NULL,
  `request_item_id` bigint unsigned DEFAULT NULL,
  `param_key` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `measured_value` decimal(10,2) NOT NULL,
  `tested_at` datetime NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_trend_item_param` (`request_item_id`,`param_key`,`active`),
  KEY `idx_trend_lookup` (`model_id`,`param_key`,`tested_at`,`active`),
  KEY `fk_mtr_lab` (`lab_id`),
  CONSTRAINT `fk_mtr_item` FOREIGN KEY (`request_item_id`) REFERENCES `test_request_item` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_mtr_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_mtr_model` FOREIGN KEY (`model_id`) REFERENCES `product_model` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=301 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `model_trend_record`
--

LOCK TABLES `model_trend_record` WRITE;
/*!40000 ALTER TABLE `model_trend_record` DISABLE KEYS */;
INSERT INTO `model_trend_record` VALUES (1,1,2,NULL,'FL',3550.63,'2025-11-21 13:43:16',1,'2025-11-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(2,1,2,NULL,'HL',1726.77,'2025-11-21 13:43:16',1,'2025-11-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(3,1,2,NULL,'PC',1067.00,'2025-11-21 13:43:16',1,'2025-11-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(4,1,2,NULL,'ISEER',3.93,'2025-11-21 13:43:16',1,'2025-11-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(5,1,2,NULL,'CSEC',698.58,'2025-11-21 13:43:16',1,'2025-11-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(6,1,2,NULL,'FL',3480.49,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(7,1,2,NULL,'HL',1755.12,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(8,1,2,NULL,'PC',1054.57,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(9,1,2,NULL,'ISEER',3.85,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(10,1,2,NULL,'CSEC',675.99,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(11,1,2,NULL,'FL',3456.40,'2026-01-22 13:43:16',1,'2026-01-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(12,1,2,NULL,'HL',1761.50,'2026-01-22 13:43:16',1,'2026-01-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(13,1,2,NULL,'PC',1040.75,'2026-01-22 13:43:16',1,'2026-01-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(14,1,2,NULL,'ISEER',3.96,'2026-01-22 13:43:16',1,'2026-01-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(15,1,2,NULL,'CSEC',701.79,'2026-01-22 13:43:16',1,'2026-01-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(16,1,2,NULL,'FL',3504.49,'2026-02-19 13:43:16',1,'2026-02-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(17,1,2,NULL,'HL',1731.87,'2026-02-19 13:43:16',1,'2026-02-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(18,1,2,NULL,'PC',1053.25,'2026-02-19 13:43:16',1,'2026-02-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(19,1,2,NULL,'ISEER',3.84,'2026-02-19 13:43:16',1,'2026-02-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(20,1,2,NULL,'CSEC',694.67,'2026-02-19 13:43:16',1,'2026-02-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(21,1,2,NULL,'FL',3507.41,'2026-03-22 13:43:16',1,'2026-03-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(22,1,2,NULL,'HL',1754.55,'2026-03-22 13:43:16',1,'2026-03-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(23,1,2,NULL,'PC',1046.49,'2026-03-22 13:43:16',1,'2026-03-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(24,1,2,NULL,'ISEER',3.85,'2026-03-22 13:43:16',1,'2026-03-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(25,1,2,NULL,'CSEC',685.48,'2026-03-22 13:43:16',1,'2026-03-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(26,1,2,NULL,'FL',3476.29,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(27,1,2,NULL,'HL',1724.80,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(28,1,2,NULL,'PC',1073.96,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(29,1,2,NULL,'ISEER',3.92,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(30,1,2,NULL,'CSEC',706.26,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(31,1,2,NULL,'FL',3520.33,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(32,1,2,NULL,'HL',1782.81,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(33,1,2,NULL,'PC',1070.78,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(34,1,2,NULL,'ISEER',3.85,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(35,1,2,NULL,'CSEC',686.13,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(36,1,2,NULL,'FL',3521.01,'2026-06-24 13:43:16',1,'2026-06-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(37,1,2,NULL,'HL',1741.44,'2026-06-24 13:43:16',1,'2026-06-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(38,1,2,NULL,'PC',1064.58,'2026-06-24 13:43:16',1,'2026-06-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(39,1,2,NULL,'ISEER',3.85,'2026-06-24 13:43:16',1,'2026-06-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(40,1,2,NULL,'CSEC',691.79,'2026-06-24 13:43:16',1,'2026-06-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(41,1,2,NULL,'FL',3570.14,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(42,1,2,NULL,'HL',1743.71,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(43,1,2,NULL,'PC',1087.05,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(44,1,2,NULL,'ISEER',3.87,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(45,1,2,NULL,'CSEC',689.61,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(46,1,2,NULL,'FL',3532.94,'2026-08-18 13:43:16',1,'2026-08-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(47,1,2,NULL,'HL',1735.59,'2026-08-18 13:43:16',1,'2026-08-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(48,1,2,NULL,'PC',1045.74,'2026-08-18 13:43:16',1,'2026-08-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(49,1,2,NULL,'ISEER',3.93,'2026-08-18 13:43:16',1,'2026-08-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(50,1,2,NULL,'CSEC',677.63,'2026-08-18 13:43:16',1,'2026-08-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(51,1,2,NULL,'FL',3571.35,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(52,1,2,NULL,'HL',1784.95,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(53,1,2,NULL,'PC',1087.44,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(54,1,2,NULL,'ISEER',3.95,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(55,1,2,NULL,'CSEC',698.45,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(56,1,2,NULL,'FL',3425.96,'2026-10-20 13:43:16',1,'2026-10-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(57,1,2,NULL,'HL',1737.56,'2026-10-20 13:43:16',1,'2026-10-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(58,1,2,NULL,'PC',1037.08,'2026-10-20 13:43:16',1,'2026-10-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(59,1,2,NULL,'ISEER',4.00,'2026-10-20 13:43:16',1,'2026-10-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(60,1,2,NULL,'CSEC',685.74,'2026-10-20 13:43:16',1,'2026-10-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(61,1,4,NULL,'FL',4236.59,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(62,1,4,NULL,'HL',2129.09,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(63,1,4,NULL,'PC',1346.83,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(64,1,4,NULL,'ISEER',3.92,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(65,1,4,NULL,'CSEC',861.70,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(66,1,4,NULL,'FL',4278.35,'2025-12-22 13:43:16',1,'2025-12-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(67,1,4,NULL,'HL',2101.39,'2025-12-22 13:43:16',1,'2025-12-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(68,1,4,NULL,'PC',1288.84,'2025-12-22 13:43:16',1,'2025-12-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(69,1,4,NULL,'ISEER',3.82,'2025-12-22 13:43:16',1,'2025-12-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(70,1,4,NULL,'CSEC',847.70,'2025-12-22 13:43:16',1,'2025-12-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(71,1,4,NULL,'FL',4335.56,'2026-01-24 13:43:16',1,'2026-01-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(72,1,4,NULL,'HL',2152.09,'2026-01-24 13:43:16',1,'2026-01-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(73,1,4,NULL,'PC',1341.56,'2026-01-24 13:43:16',1,'2026-01-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(74,1,4,NULL,'ISEER',3.89,'2026-01-24 13:43:16',1,'2026-01-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(75,1,4,NULL,'CSEC',834.65,'2026-01-24 13:43:16',1,'2026-01-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(76,1,4,NULL,'FL',4284.86,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(77,1,4,NULL,'HL',2102.30,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(78,1,4,NULL,'PC',1307.41,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(79,1,4,NULL,'ISEER',3.95,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(80,1,4,NULL,'CSEC',846.93,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(81,1,4,NULL,'FL',4288.42,'2026-03-21 13:43:16',1,'2026-03-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(82,1,4,NULL,'HL',2140.11,'2026-03-21 13:43:16',1,'2026-03-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(83,1,4,NULL,'PC',1289.04,'2026-03-21 13:43:16',1,'2026-03-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(84,1,4,NULL,'ISEER',3.79,'2026-03-21 13:43:16',1,'2026-03-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(85,1,4,NULL,'CSEC',869.36,'2026-03-21 13:43:16',1,'2026-03-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(86,1,4,NULL,'FL',4207.27,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(87,1,4,NULL,'HL',2115.65,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(88,1,4,NULL,'PC',1347.86,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(89,1,4,NULL,'ISEER',3.82,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(90,1,4,NULL,'CSEC',853.07,'2026-04-22 13:43:16',1,'2026-04-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(91,1,4,NULL,'FL',4408.28,'2026-05-25 13:43:16',1,'2026-05-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(92,1,4,NULL,'HL',2173.67,'2026-05-25 13:43:16',1,'2026-05-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(93,1,4,NULL,'PC',1337.06,'2026-05-25 13:43:16',1,'2026-05-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(94,1,4,NULL,'ISEER',3.90,'2026-05-25 13:43:16',1,'2026-05-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(95,1,4,NULL,'CSEC',847.03,'2026-05-25 13:43:16',1,'2026-05-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(96,1,4,NULL,'FL',4404.96,'2026-06-19 13:43:16',1,'2026-06-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(97,1,4,NULL,'HL',2101.90,'2026-06-19 13:43:16',1,'2026-06-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(98,1,4,NULL,'PC',1295.34,'2026-06-19 13:43:16',1,'2026-06-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(99,1,4,NULL,'ISEER',3.90,'2026-06-19 13:43:16',1,'2026-06-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(100,1,4,NULL,'CSEC',845.48,'2026-06-19 13:43:16',1,'2026-06-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(101,1,4,NULL,'FL',4202.12,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(102,1,4,NULL,'HL',2140.07,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(103,1,4,NULL,'PC',1313.62,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(104,1,4,NULL,'ISEER',3.79,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(105,1,4,NULL,'CSEC',829.80,'2026-07-20 13:43:16',1,'2026-07-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(106,1,4,NULL,'FL',4328.70,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(107,1,4,NULL,'HL',2204.87,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(108,1,4,NULL,'PC',1303.02,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(109,1,4,NULL,'ISEER',3.89,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(110,1,4,NULL,'CSEC',862.74,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(111,1,4,NULL,'FL',4392.67,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(112,1,4,NULL,'HL',2158.93,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(113,1,4,NULL,'PC',1297.38,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(114,1,4,NULL,'ISEER',3.87,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(115,1,4,NULL,'CSEC',857.86,'2026-09-17 13:43:16',1,'2026-09-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(116,1,4,NULL,'FL',4346.47,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(117,1,4,NULL,'HL',2141.05,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(118,1,4,NULL,'PC',1350.91,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(119,1,4,NULL,'ISEER',3.93,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(120,1,4,NULL,'CSEC',859.22,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(121,1,1,NULL,'FL',5152.68,'2025-11-23 13:43:16',1,'2025-11-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(122,1,1,NULL,'HL',2599.82,'2025-11-23 13:43:16',1,'2025-11-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(123,1,1,NULL,'PC',1614.66,'2025-11-23 13:43:16',1,'2025-11-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(124,1,1,NULL,'ISEER',3.95,'2025-11-23 13:43:16',1,'2025-11-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(125,1,1,NULL,'CSEC',1008.00,'2025-11-23 13:43:16',1,'2025-11-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(126,1,1,NULL,'FL',4984.82,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(127,1,1,NULL,'HL',2586.67,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(128,1,1,NULL,'PC',1615.67,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(129,1,1,NULL,'ISEER',3.84,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(130,1,1,NULL,'CSEC',1014.11,'2025-12-25 13:43:16',1,'2025-12-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(131,1,1,NULL,'FL',5106.28,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(132,1,1,NULL,'HL',2546.13,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(133,1,1,NULL,'PC',1562.48,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(134,1,1,NULL,'ISEER',3.84,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(135,1,1,NULL,'CSEC',995.03,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(136,1,1,NULL,'FL',5135.37,'2026-02-23 13:43:16',1,'2026-02-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(137,1,1,NULL,'HL',2537.79,'2026-02-23 13:43:16',1,'2026-02-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(138,1,1,NULL,'PC',1542.99,'2026-02-23 13:43:16',1,'2026-02-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(139,1,1,NULL,'ISEER',3.96,'2026-02-23 13:43:16',1,'2026-02-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(140,1,1,NULL,'CSEC',991.68,'2026-02-23 13:43:16',1,'2026-02-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(141,1,1,NULL,'FL',5026.68,'2026-03-24 13:43:16',1,'2026-03-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(142,1,1,NULL,'HL',2569.19,'2026-03-24 13:43:16',1,'2026-03-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(143,1,1,NULL,'PC',1594.61,'2026-03-24 13:43:16',1,'2026-03-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(144,1,1,NULL,'ISEER',3.96,'2026-03-24 13:43:16',1,'2026-03-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(145,1,1,NULL,'CSEC',1011.48,'2026-03-24 13:43:16',1,'2026-03-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(146,1,1,NULL,'FL',5164.05,'2026-04-20 13:43:16',1,'2026-04-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(147,1,1,NULL,'HL',2589.69,'2026-04-20 13:43:16',1,'2026-04-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(148,1,1,NULL,'PC',1564.54,'2026-04-20 13:43:16',1,'2026-04-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(149,1,1,NULL,'ISEER',3.95,'2026-04-20 13:43:16',1,'2026-04-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(150,1,1,NULL,'CSEC',1003.32,'2026-04-20 13:43:16',1,'2026-04-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(151,1,1,NULL,'FL',5011.33,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(152,1,1,NULL,'HL',2562.22,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(153,1,1,NULL,'PC',1567.50,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(154,1,1,NULL,'ISEER',3.91,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(155,1,1,NULL,'CSEC',1011.89,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(156,1,1,NULL,'FL',5087.93,'2026-06-23 13:43:16',1,'2026-06-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(157,1,1,NULL,'HL',2564.06,'2026-06-23 13:43:16',1,'2026-06-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(158,1,1,NULL,'PC',1563.99,'2026-06-23 13:43:16',1,'2026-06-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(159,1,1,NULL,'ISEER',4.02,'2026-06-23 13:43:16',1,'2026-06-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(160,1,1,NULL,'CSEC',995.55,'2026-06-23 13:43:16',1,'2026-06-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(161,1,1,NULL,'FL',5058.28,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(162,1,1,NULL,'HL',2577.54,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(163,1,1,NULL,'PC',1556.67,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(164,1,1,NULL,'ISEER',3.97,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(165,1,1,NULL,'CSEC',1011.80,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(166,1,1,NULL,'FL',5079.91,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(167,1,1,NULL,'HL',2542.37,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(168,1,1,NULL,'PC',1565.35,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(169,1,1,NULL,'ISEER',3.83,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(170,1,1,NULL,'CSEC',995.44,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(171,1,1,NULL,'FL',5073.44,'2026-09-18 13:43:16',1,'2026-09-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(172,1,1,NULL,'HL',2534.19,'2026-09-18 13:43:16',1,'2026-09-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(173,1,1,NULL,'PC',1576.15,'2026-09-18 13:43:16',1,'2026-09-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(174,1,1,NULL,'ISEER',3.99,'2026-09-18 13:43:16',1,'2026-09-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(175,1,1,NULL,'CSEC',1018.06,'2026-09-18 13:43:16',1,'2026-09-18 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(176,1,1,NULL,'FL',5112.99,'2026-10-19 13:43:16',1,'2026-10-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(177,1,1,NULL,'HL',2506.80,'2026-10-19 13:43:16',1,'2026-10-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(178,1,1,NULL,'PC',1604.59,'2026-10-19 13:43:16',1,'2026-10-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(179,1,1,NULL,'ISEER',3.90,'2026-10-19 13:43:16',1,'2026-10-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(180,1,1,NULL,'CSEC',1019.58,'2026-10-19 13:43:16',1,'2026-10-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(181,1,5,NULL,'FL',5196.19,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(182,1,5,NULL,'HL',2553.31,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(183,1,5,NULL,'PC',1354.15,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(184,1,5,NULL,'ISEER',5.07,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(185,1,5,NULL,'CSEC',868.87,'2025-11-26 13:43:16',1,'2025-11-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(186,1,5,NULL,'FL',5298.64,'2025-12-24 13:43:16',1,'2025-12-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(187,1,5,NULL,'HL',2565.77,'2025-12-24 13:43:16',1,'2025-12-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(188,1,5,NULL,'PC',1395.76,'2025-12-24 13:43:16',1,'2025-12-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(189,1,5,NULL,'ISEER',5.15,'2025-12-24 13:43:16',1,'2025-12-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(190,1,5,NULL,'CSEC',882.03,'2025-12-24 13:43:16',1,'2025-12-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(191,1,5,NULL,'FL',5333.41,'2026-01-23 13:43:16',1,'2026-01-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(192,1,5,NULL,'HL',2539.71,'2026-01-23 13:43:16',1,'2026-01-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(193,1,5,NULL,'PC',1388.74,'2026-01-23 13:43:16',1,'2026-01-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(194,1,5,NULL,'ISEER',5.13,'2026-01-23 13:43:16',1,'2026-01-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(195,1,5,NULL,'CSEC',842.67,'2026-01-23 13:43:16',1,'2026-01-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(196,1,5,NULL,'FL',5174.49,'2026-02-22 13:43:16',1,'2026-02-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(197,1,5,NULL,'HL',2596.29,'2026-02-22 13:43:16',1,'2026-02-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(198,1,5,NULL,'PC',1396.20,'2026-02-22 13:43:16',1,'2026-02-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(199,1,5,NULL,'ISEER',5.05,'2026-02-22 13:43:16',1,'2026-02-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(200,1,5,NULL,'CSEC',848.28,'2026-02-22 13:43:16',1,'2026-02-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(201,1,5,NULL,'FL',5154.80,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(202,1,5,NULL,'HL',2621.90,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(203,1,5,NULL,'PC',1406.13,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(204,1,5,NULL,'ISEER',5.03,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(205,1,5,NULL,'CSEC',873.09,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(206,1,5,NULL,'FL',5243.80,'2026-04-24 13:43:16',1,'2026-04-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(207,1,5,NULL,'HL',2587.27,'2026-04-24 13:43:16',1,'2026-04-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(208,1,5,NULL,'PC',1356.29,'2026-04-24 13:43:16',1,'2026-04-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(209,1,5,NULL,'ISEER',5.04,'2026-04-24 13:43:16',1,'2026-04-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(210,1,5,NULL,'CSEC',863.90,'2026-04-24 13:43:16',1,'2026-04-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(211,1,5,NULL,'FL',5237.66,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(212,1,5,NULL,'HL',2623.22,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(213,1,5,NULL,'PC',1413.83,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(214,1,5,NULL,'ISEER',5.01,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(215,1,5,NULL,'CSEC',842.35,'2026-05-23 13:43:16',1,'2026-05-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(216,1,5,NULL,'FL',5124.70,'2026-06-21 13:43:16',1,'2026-06-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(217,1,5,NULL,'HL',2666.05,'2026-06-21 13:43:16',1,'2026-06-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(218,1,5,NULL,'PC',1350.62,'2026-06-21 13:43:16',1,'2026-06-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(219,1,5,NULL,'ISEER',5.24,'2026-06-21 13:43:16',1,'2026-06-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(220,1,5,NULL,'CSEC',864.62,'2026-06-21 13:43:16',1,'2026-06-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(221,1,5,NULL,'FL',5145.91,'2026-07-22 13:43:16',1,'2026-07-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(222,1,5,NULL,'HL',2564.48,'2026-07-22 13:43:16',1,'2026-07-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(223,1,5,NULL,'PC',1375.01,'2026-07-22 13:43:16',1,'2026-07-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(224,1,5,NULL,'ISEER',5.10,'2026-07-22 13:43:16',1,'2026-07-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(225,1,5,NULL,'CSEC',866.24,'2026-07-22 13:43:16',1,'2026-07-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(226,1,5,NULL,'FL',5234.38,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(227,1,5,NULL,'HL',2558.05,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(228,1,5,NULL,'PC',1412.49,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(229,1,5,NULL,'ISEER',5.24,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(230,1,5,NULL,'CSEC',881.60,'2026-08-22 13:43:16',1,'2026-08-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(231,1,5,NULL,'FL',5300.43,'2026-09-22 13:43:16',1,'2026-09-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(232,1,5,NULL,'HL',2653.33,'2026-09-22 13:43:16',1,'2026-09-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(233,1,5,NULL,'PC',1352.32,'2026-09-22 13:43:16',1,'2026-09-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(234,1,5,NULL,'ISEER',5.01,'2026-09-22 13:43:16',1,'2026-09-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(235,1,5,NULL,'CSEC',876.47,'2026-09-22 13:43:16',1,'2026-09-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(236,1,5,NULL,'FL',5244.49,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(237,1,5,NULL,'HL',2642.33,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(238,1,5,NULL,'PC',1368.18,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(239,1,5,NULL,'ISEER',5.19,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(240,1,5,NULL,'CSEC',853.95,'2026-10-17 13:43:16',1,'2026-10-17 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(241,1,3,NULL,'FL',6656.70,'2025-11-25 13:43:16',1,'2025-11-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(242,1,3,NULL,'HL',3475.76,'2025-11-25 13:43:16',1,'2025-11-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(243,1,3,NULL,'PC',1734.83,'2025-11-25 13:43:16',1,'2025-11-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(244,1,3,NULL,'ISEER',5.05,'2025-11-25 13:43:16',1,'2025-11-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(245,1,3,NULL,'CSEC',1082.52,'2025-11-25 13:43:16',1,'2025-11-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(246,1,3,NULL,'FL',6824.76,'2025-12-23 13:43:16',1,'2025-12-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(247,1,3,NULL,'HL',3421.82,'2025-12-23 13:43:16',1,'2025-12-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(248,1,3,NULL,'PC',1731.05,'2025-12-23 13:43:16',1,'2025-12-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(249,1,3,NULL,'ISEER',5.13,'2025-12-23 13:43:16',1,'2025-12-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(250,1,3,NULL,'CSEC',1123.82,'2025-12-23 13:43:16',1,'2025-12-23 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(251,1,3,NULL,'FL',6945.38,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(252,1,3,NULL,'HL',3440.51,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(253,1,3,NULL,'PC',1764.80,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(254,1,3,NULL,'ISEER',5.03,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(255,1,3,NULL,'CSEC',1075.65,'2026-01-25 13:43:16',1,'2026-01-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(256,1,3,NULL,'FL',6687.41,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(257,1,3,NULL,'HL',3372.77,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(258,1,3,NULL,'PC',1741.81,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(259,1,3,NULL,'ISEER',5.13,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(260,1,3,NULL,'CSEC',1097.90,'2026-02-20 13:43:16',1,'2026-02-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(261,1,3,NULL,'FL',6916.74,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(262,1,3,NULL,'HL',3428.95,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(263,1,3,NULL,'PC',1787.96,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(264,1,3,NULL,'ISEER',5.07,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(265,1,3,NULL,'CSEC',1105.21,'2026-03-26 13:43:16',1,'2026-03-26 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(266,1,3,NULL,'FL',6844.55,'2026-04-25 13:43:16',1,'2026-04-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(267,1,3,NULL,'HL',3465.57,'2026-04-25 13:43:16',1,'2026-04-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(268,1,3,NULL,'PC',1772.32,'2026-04-25 13:43:16',1,'2026-04-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(269,1,3,NULL,'ISEER',4.93,'2026-04-25 13:43:16',1,'2026-04-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(270,1,3,NULL,'CSEC',1115.40,'2026-04-25 13:43:16',1,'2026-04-25 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(271,1,3,NULL,'FL',6933.79,'2026-05-24 13:43:16',1,'2026-05-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(272,1,3,NULL,'HL',3433.29,'2026-05-24 13:43:16',1,'2026-05-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(273,1,3,NULL,'PC',1720.94,'2026-05-24 13:43:16',1,'2026-05-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(274,1,3,NULL,'ISEER',4.97,'2026-05-24 13:43:16',1,'2026-05-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(275,1,3,NULL,'CSEC',1119.85,'2026-05-24 13:43:16',1,'2026-05-24 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(276,1,3,NULL,'FL',6821.46,'2026-06-20 13:43:16',1,'2026-06-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(277,1,3,NULL,'HL',3350.79,'2026-06-20 13:43:16',1,'2026-06-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(278,1,3,NULL,'PC',1713.61,'2026-06-20 13:43:16',1,'2026-06-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(279,1,3,NULL,'ISEER',4.97,'2026-06-20 13:43:16',1,'2026-06-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(280,1,3,NULL,'CSEC',1102.86,'2026-06-20 13:43:16',1,'2026-06-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(281,1,3,NULL,'FL',6950.69,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(282,1,3,NULL,'HL',3323.53,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(283,1,3,NULL,'PC',1774.39,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(284,1,3,NULL,'ISEER',5.07,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(285,1,3,NULL,'CSEC',1095.52,'2026-07-19 13:43:16',1,'2026-07-19 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(286,1,3,NULL,'FL',6812.40,'2026-08-20 13:43:16',1,'2026-08-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(287,1,3,NULL,'HL',3419.50,'2026-08-20 13:43:16',1,'2026-08-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(288,1,3,NULL,'PC',1774.60,'2026-08-20 13:43:16',1,'2026-08-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(289,1,3,NULL,'ISEER',5.02,'2026-08-20 13:43:16',1,'2026-08-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(290,1,3,NULL,'CSEC',1074.62,'2026-08-20 13:43:16',1,'2026-08-20 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(291,1,3,NULL,'FL',6909.44,'2026-09-21 13:43:16',1,'2026-09-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(292,1,3,NULL,'HL',3379.00,'2026-09-21 13:43:16',1,'2026-09-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(293,1,3,NULL,'PC',1718.71,'2026-09-21 13:43:16',1,'2026-09-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(294,1,3,NULL,'ISEER',4.95,'2026-09-21 13:43:16',1,'2026-09-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(295,1,3,NULL,'CSEC',1089.58,'2026-09-21 13:43:16',1,'2026-09-21 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(296,1,3,NULL,'FL',6835.16,'2026-10-22 13:43:16',1,'2026-10-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(297,1,3,NULL,'HL',3402.05,'2026-10-22 13:43:16',1,'2026-10-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(298,1,3,NULL,'PC',1769.45,'2026-10-22 13:43:16',1,'2026-10-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(299,1,3,NULL,'ISEER',5.13,'2026-10-22 13:43:16',1,'2026-10-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL),(300,1,3,NULL,'CSEC',1087.30,'2026-10-22 13:43:16',1,'2026-10-22 13:43:16',1,'2026-11-21 13:43:15',NULL,NULL,NULL);
/*!40000 ALTER TABLE `model_trend_record` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ncr_action_log`
--

DROP TABLE IF EXISTS `ncr_action_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ncr_action_log` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `ncr_id` bigint unsigned NOT NULL,
  `action_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ncr_log` (`ncr_id`),
  CONSTRAINT `fk_nal_ncr` FOREIGN KEY (`ncr_id`) REFERENCES `ncr_record` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ncr_action_log`
--

LOCK TABLES `ncr_action_log` WRITE;
/*!40000 ALTER TABLE `ncr_action_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `ncr_action_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ncr_attachment`
--

DROP TABLE IF EXISTS `ncr_attachment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ncr_attachment` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `ncr_id` bigint unsigned NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `caption` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ncr_att` (`ncr_id`,`active`),
  CONSTRAINT `fk_na_ncr` FOREIGN KEY (`ncr_id`) REFERENCES `ncr_record` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ncr_attachment`
--

LOCK TABLES `ncr_attachment` WRITE;
/*!40000 ALTER TABLE `ncr_attachment` DISABLE KEYS */;
/*!40000 ALTER TABLE `ncr_attachment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ncr_record`
--

DROP TABLE IF EXISTS `ncr_record`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ncr_record` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `ncr_no` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `request_id` bigint unsigned NOT NULL,
  `request_item_id` bigint unsigned DEFAULT NULL,
  `ncr_source` enum('LRR','PRR','TLDR','OQC','Field','DQA') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DQA',
  `severity` enum('Minor','Major','Critical') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Minor',
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `problem_description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `why_1` text COLLATE utf8mb4_unicode_ci,
  `why_2` text COLLATE utf8mb4_unicode_ci,
  `why_3` text COLLATE utf8mb4_unicode_ci,
  `containment_action` text COLLATE utf8mb4_unicode_ci,
  `permanent_action` text COLLATE utf8mb4_unicode_ci,
  `preventive_action` text COLLATE utf8mb4_unicode_ci,
  `effectiveness_review` text COLLATE utf8mb4_unicode_ci,
  `responsible_user_id` bigint unsigned DEFAULT NULL,
  `status` enum('Open','Action in progress','Under review','Closed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Open',
  `target_closure_date` date DEFAULT NULL,
  `closed_at` datetime DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_ncr_no` (`lab_id`,`ncr_no`,`active`),
  KEY `idx_ncr_status` (`lab_id`,`status`,`active`),
  KEY `idx_ncr_req` (`request_id`,`active`),
  KEY `fk_ncr_item` (`request_item_id`),
  KEY `fk_ncr_resp` (`responsible_user_id`),
  CONSTRAINT `fk_ncr_item` FOREIGN KEY (`request_item_id`) REFERENCES `test_request_item` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_ncr_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_ncr_req` FOREIGN KEY (`request_id`) REFERENCES `test_request` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_ncr_resp` FOREIGN KEY (`responsible_user_id`) REFERENCES `user_master` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ncr_record`
--

LOCK TABLES `ncr_record` WRITE;
/*!40000 ALTER TABLE `ncr_record` DISABLE KEYS */;
/*!40000 ALTER TABLE `ncr_record` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_model`
--

DROP TABLE IF EXISTS `product_model`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_model` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `model_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `model_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Inverter Split',
  `brand` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IFB',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_model_code` (`model_code`,`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_model`
--

LOCK TABLES `product_model` WRITE;
/*!40000 ALTER TABLE `product_model` DISABLE KEYS */;
INSERT INTO `product_model` VALUES (1,'CI183GD22RGM3','1.5 T 3★ Inverter Split','Inverter Split','IFB',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(2,'CI123GD22RGM3','1.0 T 3★ Inverter Split','Inverter Split','IFB',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(3,'CI243HD32RGM5','2.0 T 5★ Inverter Split','Inverter Split','IFB',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(4,'CI153DH12RGM3','1.25 T 3★ Inverter Split','Inverter Split','IFB',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(5,'CI183IN32RGM5','1.5 T 5★ Inverter Split','Inverter Split','IFB',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL);
/*!40000 ALTER TABLE `product_model` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `report_library_entry`
--

DROP TABLE IF EXISTS `report_library_entry`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `report_library_entry` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `request_id` bigint unsigned NOT NULL,
  `model_id` bigint unsigned NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_size_bytes` bigint unsigned NOT NULL,
  `summary` text COLLATE utf8mb4_unicode_ci,
  `total_tests` smallint unsigned NOT NULL,
  `ng_tests` smallint unsigned NOT NULL DEFAULT '0',
  `published_at` datetime NOT NULL,
  `published_by` bigint unsigned NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lib_req` (`request_id`,`active`),
  KEY `idx_lib_model` (`lab_id`,`model_id`,`published_at`,`active`),
  KEY `fk_rle_model` (`model_id`),
  KEY `fk_rle_pub` (`published_by`),
  CONSTRAINT `fk_rle_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_rle_model` FOREIGN KEY (`model_id`) REFERENCES `product_model` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_rle_pub` FOREIGN KEY (`published_by`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_rle_req` FOREIGN KEY (`request_id`) REFERENCES `test_request` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `report_library_entry`
--

LOCK TABLES `report_library_entry` WRITE;
/*!40000 ALTER TABLE `report_library_entry` DISABLE KEYS */;
/*!40000 ALTER TABLE `report_library_entry` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `request_approval_history`
--

DROP TABLE IF EXISTS `request_approval_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `request_approval_history` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `request_id` bigint unsigned NOT NULL,
  `approval_stage` enum('request','report','special','reapproval') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'request',
  `cycle_number` smallint unsigned NOT NULL DEFAULT '1',
  `role_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `approver_id` bigint unsigned NOT NULL,
  `decision` enum('pending','approved','returned','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `comment` text COLLATE utf8mb4_unicode_ci,
  `action_timestamp` datetime DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_stage_cycle_role` (`request_id`,`approval_stage`,`cycle_number`,`role_code`,`active`),
  KEY `idx_appr_pending` (`approver_id`,`decision`,`active`),
  CONSTRAINT `fk_rah_approver` FOREIGN KEY (`approver_id`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_rah_req` FOREIGN KEY (`request_id`) REFERENCES `test_request` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `request_approval_history`
--

LOCK TABLES `request_approval_history` WRITE;
/*!40000 ALTER TABLE `request_approval_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `request_approval_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_master`
--

DROP TABLE IF EXISTS `role_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_master` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `role_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_name` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned DEFAULT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_role_code` (`role_code`,`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_master`
--

LOCK TABLES `role_master` WRITE;
/*!40000 ALTER TABLE `role_master` DISABLE KEYS */;
INSERT INTO `role_master` VALUES (1,'SUPER_ADMIN','Super Admin','Unrestricted enterprise-wide system governance & administration',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(2,'HOD','QA HOD','Quality Assurance Head of Department with approval authorities',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(3,'INC','Lab Incharge','Laboratory Incharge with chamber custody and scheduling control',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(4,'RD','R&D Engineer','Research & Development Design Engineer',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(5,'TECH','Lab Technician','Operating technician executing tests and logging runs',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(6,'OPR','Inspection Operator','Pre-test visual and electrical inspection operator',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(7,'LOG','Logistics PIC','Sample transit, warehouse posting and storekeeper PIC',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(8,'REQ','Test Requestor','Engineering requestor submitting test requisitions',1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL);
/*!40000 ALTER TABLE `role_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schedule_block`
--

DROP TABLE IF EXISTS `schedule_block`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schedule_block` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `facility_id` bigint unsigned NOT NULL,
  `block_kind` enum('test','special') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'test',
  `request_item_id` bigint unsigned DEFAULT NULL,
  `special_request_id` bigint unsigned DEFAULT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `planned_start` datetime NOT NULL,
  `planned_end` datetime NOT NULL,
  `base_end` datetime NOT NULL,
  `actual_start` datetime DEFAULT NULL,
  `actual_end` datetime DEFAULT NULL,
  `status` enum('planned','inprogress','delayed','ended','completed','cancelled','locked') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'planned',
  `is_locked` tinyint(1) NOT NULL DEFAULT '0',
  `technician_id` bigint unsigned DEFAULT NULL,
  `scheduling_mode` enum('auto','manual') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'auto',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_block_window` (`facility_id`,`planned_start`,`planned_end`,`active`),
  KEY `idx_block_status` (`lab_id`,`status`,`active`),
  KEY `fk_sb_item` (`request_item_id`),
  KEY `fk_sb_special` (`special_request_id`),
  KEY `fk_sb_tech` (`technician_id`),
  CONSTRAINT `fk_sb_facility` FOREIGN KEY (`facility_id`) REFERENCES `lab_facility` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_sb_item` FOREIGN KEY (`request_item_id`) REFERENCES `test_request_item` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_sb_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_sb_special` FOREIGN KEY (`special_request_id`) REFERENCES `special_request` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_sb_tech` FOREIGN KEY (`technician_id`) REFERENCES `user_master` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schedule_block`
--

LOCK TABLES `schedule_block` WRITE;
/*!40000 ALTER TABLE `schedule_block` DISABLE KEYS */;
/*!40000 ALTER TABLE `schedule_block` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schedule_block_history`
--

DROP TABLE IF EXISTS `schedule_block_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schedule_block_history` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `block_id` bigint unsigned NOT NULL,
  `shift_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `old_start` datetime NOT NULL,
  `old_end` datetime NOT NULL,
  `new_start` datetime NOT NULL,
  `new_end` datetime NOT NULL,
  `reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `triggered_by_block_id` bigint unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_hist_block` (`block_id`),
  CONSTRAINT `fk_sbh_block` FOREIGN KEY (`block_id`) REFERENCES `schedule_block` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schedule_block_history`
--

LOCK TABLES `schedule_block_history` WRITE;
/*!40000 ALTER TABLE `schedule_block_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `schedule_block_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schedule_delay_log`
--

DROP TABLE IF EXISTS `schedule_delay_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schedule_delay_log` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `block_id` bigint unsigned NOT NULL,
  `delay_reason` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `delay_minutes` int unsigned NOT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `logged_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `logged_by` bigint unsigned NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_delay_reason` (`delay_reason`,`logged_at`),
  KEY `fk_sdl_block` (`block_id`),
  KEY `fk_sdl_user` (`logged_by`),
  CONSTRAINT `fk_sdl_block` FOREIGN KEY (`block_id`) REFERENCES `schedule_block` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_sdl_user` FOREIGN KEY (`logged_by`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schedule_delay_log`
--

LOCK TABLES `schedule_delay_log` WRITE;
/*!40000 ALTER TABLE `schedule_delay_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `schedule_delay_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shipping_photo_slot_master`
--

DROP TABLE IF EXISTS `shipping_photo_slot_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shipping_photo_slot_master` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `slot_code` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slot_name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_mandatory` tinyint(1) NOT NULL DEFAULT '1',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_slot_code` (`slot_code`,`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shipping_photo_slot_master`
--

LOCK TABLES `shipping_photo_slot_master` WRITE;
/*!40000 ALTER TABLE `shipping_photo_slot_master` DISABLE KEYS */;
INSERT INTO `shipping_photo_slot_master` VALUES (1,'carton','Carton – front/label',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(2,'oduPack','ODU packed with pipe coil',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(3,'oduFront','ODU front view',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(4,'legL','Basepan leg – left',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(5,'legR','Basepan leg – right',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(6,'mp1','Basepan mounting point – 1',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(7,'mp2','Basepan mounting point – 2',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(8,'mp3','Basepan mounting point – 3',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(9,'other','Other / additional',0,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL);
/*!40000 ALTER TABLE `shipping_photo_slot_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shipping_report`
--

DROP TABLE IF EXISTS `shipping_report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shipping_report` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `report_no` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `report_type` enum('1st Release','Revision') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '1st Release',
  `report_date` date NOT NULL,
  `prepared_by` bigint unsigned NOT NULL,
  `approved_by` bigint unsigned DEFAULT NULL,
  `model_id` bigint unsigned NOT NULL,
  `scan_serial` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `platform_idu` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `platform_odu` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `grade` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `event_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CI',
  `testing_period` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `test_standard` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `supply_voltage` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT '230V / 50Hz',
  `climate_class` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT 'T1',
  `ikit_length` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT '3.0m',
  `request_id` bigint unsigned DEFAULT NULL,
  `overall_concl` enum('OK','NG') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OK',
  `comments` text COLLATE utf8mb4_unicode_ci,
  `status` enum('draft','submitted','approved') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_ship_no` (`lab_id`,`report_no`,`active`),
  KEY `idx_ship_status` (`lab_id`,`status`,`active`),
  KEY `fk_shr_model` (`model_id`),
  KEY `fk_shr_prep` (`prepared_by`),
  KEY `fk_shr_appr` (`approved_by`),
  KEY `fk_shr_req` (`request_id`),
  CONSTRAINT `fk_shr_appr` FOREIGN KEY (`approved_by`) REFERENCES `user_master` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_shr_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_shr_model` FOREIGN KEY (`model_id`) REFERENCES `product_model` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_shr_prep` FOREIGN KEY (`prepared_by`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_shr_req` FOREIGN KEY (`request_id`) REFERENCES `test_request` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shipping_report`
--

LOCK TABLES `shipping_report` WRITE;
/*!40000 ALTER TABLE `shipping_report` DISABLE KEYS */;
/*!40000 ALTER TABLE `shipping_report` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shipping_report_photo`
--

DROP TABLE IF EXISTS `shipping_report_photo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shipping_report_photo` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `report_id` bigint unsigned NOT NULL,
  `slot_id` int unsigned NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ship_slot` (`report_id`,`slot_id`,`active`),
  KEY `fk_srp_slot` (`slot_id`),
  CONSTRAINT `fk_srp_rep` FOREIGN KEY (`report_id`) REFERENCES `shipping_report` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_srp_slot` FOREIGN KEY (`slot_id`) REFERENCES `shipping_photo_slot_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shipping_report_photo`
--

LOCK TABLES `shipping_report_photo` WRITE;
/*!40000 ALTER TABLE `shipping_report_photo` DISABLE KEYS */;
/*!40000 ALTER TABLE `shipping_report_photo` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shipping_test_sequence`
--

DROP TABLE IF EXISTS `shipping_test_sequence`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shipping_test_sequence` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `report_id` bigint unsigned NOT NULL,
  `test_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `specification` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `observations` text COLLATE utf8mb4_unicode_ci,
  `conclusion` enum('OK','NG') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OK',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ship_seq` (`report_id`,`active`),
  CONSTRAINT `fk_sts_rep` FOREIGN KEY (`report_id`) REFERENCES `shipping_report` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shipping_test_sequence`
--

LOCK TABLES `shipping_test_sequence` WRITE;
/*!40000 ALTER TABLE `shipping_test_sequence` DISABLE KEYS */;
/*!40000 ALTER TABLE `shipping_test_sequence` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `special_request`
--

DROP TABLE IF EXISTS `special_request`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `special_request` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `special_no` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `request_type` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `facility_id` bigint unsigned NOT NULL,
  `facility_ids` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `urgency` enum('Normal','High','Emergency','Critical') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Normal',
  `linked_request_id` bigint unsigned DEFAULT NULL,
  `linked_test_ids` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `rd_approver_id` bigint unsigned DEFAULT NULL,
  `state` enum('PENDING','APPROVED','PLACED','RETURNED','REJECTED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_special_no` (`lab_id`,`special_no`,`active`),
  KEY `idx_special_status` (`lab_id`,`state`,`active`),
  KEY `fk_sr_facility` (`facility_id`),
  CONSTRAINT `fk_sr_facility` FOREIGN KEY (`facility_id`) REFERENCES `lab_facility` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_sr_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `special_request`
--

LOCK TABLES `special_request` WRITE;
/*!40000 ALTER TABLE `special_request` DISABLE KEYS */;
/*!40000 ALTER TABLE `special_request` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_category`
--

DROP TABLE IF EXISTS `test_category`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_category` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `category_name` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `display_order` smallint unsigned NOT NULL DEFAULT '1',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cat_name` (`category_name`,`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_category`
--

LOCK TABLES `test_category` WRITE;
/*!40000 ALTER TABLE `test_category` DISABLE KEYS */;
INSERT INTO `test_category` VALUES (1,'Performance',1,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(2,'Reliability',2,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(3,'Environmental',3,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(4,'Safety & Structural',4,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(5,'Functional & General',5,1,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL);
/*!40000 ALTER TABLE `test_category` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_master`
--

DROP TABLE IF EXISTS `test_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_master` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `category_id` int unsigned NOT NULL,
  `test_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `test_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `run_minutes` int unsigned NOT NULL,
  `duration_15m_minutes` int DEFAULT NULL,
  `install_minutes` int unsigned NOT NULL DEFAULT '0',
  `condition_minutes` int unsigned NOT NULL DEFAULT '0',
  `buffer_minutes` int unsigned NOT NULL DEFAULT '0',
  `test_condition` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `idu_db_temp` decimal(5,1) DEFAULT NULL,
  `idu_wb_temp` decimal(5,1) DEFAULT NULL,
  `odu_db_temp` decimal(5,1) DEFAULT NULL,
  `odu_wb_temp` decimal(5,1) DEFAULT NULL,
  `test_mode` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `execution_type` enum('CHAMBER','EXTERNAL_LAB','OFFLINE_BENCH') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CHAMBER',
  `ikit_applicable` tinyint(1) NOT NULL DEFAULT '1',
  `standard_ref` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `note` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_test_code` (`lab_id`,`test_code`,`active`),
  KEY `idx_test_cat` (`lab_id`,`category_id`,`active`),
  KEY `fk_tm_cat` (`category_id`),
  CONSTRAINT `fk_tm_cat` FOREIGN KEY (`category_id`) REFERENCES `test_category` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tm_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_master`
--

LOCK TABLES `test_master` WRITE;
/*!40000 ALTER TABLE `test_master` DISABLE KEYS */;
INSERT INTO `test_master` VALUES (1,1,1,'T01','RPM & Cooling Capacity Test (BIS)',390,390,0,0,0,'27/19 | 35/24',NULL,NULL,NULL,NULL,'Test Mode','CHAMBER',1,'IFB Standard','Full Load 4h30 + Half Load 4h30',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(2,1,1,'T02','Cooling Capacity Derating Test @48ºC #1 (IDU DBT 32ºC)',210,NULL,0,0,0,'32/23 | 48/29',32.0,23.0,48.0,29.0,'Super ( Turbo Mode )','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(3,1,1,'T03','Cooling Capacity Derating Test @48ºC #2 (IDU DBT 27ºC)',210,NULL,0,0,0,'27/19 | 48/29',27.0,19.0,35.0,24.0,'Test Mode','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(4,1,1,'T04','Cooling Capacity Derating Test @53ºC (IDU DBT 32ºC)',210,NULL,0,0,0,'32/23 | 55/32',20.0,15.0,7.0,6.0,'Temp setting as per Test Mode','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(5,1,1,'T05','Cooling Capacity Derating Test @55/@58ºC (IDU DBT 32ºC)',210,NULL,0,0,0,'32/23 | 58/32',35.0,24.0,46.0,27.0,'Max Cooling / High speed','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(6,1,1,'T06','Cooling Capacity Test (Max Frequency)',210,NULL,0,0,0,'27/19 | 35/24',32.0,23.0,50.0,30.0,'Max Cooling / High speed','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(7,1,1,'T07','Cooling Capacity Test (Min Frequency)',210,NULL,0,0,0,'27/19 | 35/24',21.0,15.0,21.0,15.0,'60','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(8,1,1,'T08','RPM & Heating Capacity',210,210,0,0,0,'20/15 | 7/6',27.0,19.0,35.0,24.0,'Max Cooling / High speed','CHAMBER',1,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(9,1,2,'T09','Max Operating Conditions Test (BIS) 207V & 253V',360,360,0,0,0,'35/24 | 46/27',32.0,23.0,55.0,32.0,'Max Cooling /High Speed','CHAMBER',1,'IFB Standard','After 2 h manual tripping for each voltage',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(10,1,2,'T10','Max Operating Conditions Test (IFB) 195V & 265V',360,360,0,0,0,'32/23 | 50/30',30.0,28.6,40.0,38.0,'Max Cooling / Low speed/Vertical Lower Sharp Left or right','CHAMBER',1,'IFB Standard','After 2 h manual tripping for each voltage',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(11,1,2,'T11','Condenser Cover Test (30%) @195V',330,330,0,0,0,'32/23 | 50/30',27.0,25.7,27.0,25.7,'Max Cooling / High speed','CHAMBER',1,'IFB Standard','After 2 h manual tripping & after 1 h fan speed low',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(12,1,2,'T12','Condenser Cover Test (30%) @265V',270,270,0,0,0,'32/23 | 50/30',21.0,15.0,21.0,15.0,'Max Cooling / High speed','CHAMBER',1,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(13,1,2,'T13','Condenser Cover Test (50%, 80%, 100%)',390,390,0,0,0,'32/23 | 50/30',27.0,19.0,35.0,24.0,'Max Cooling / High speed','CHAMBER',1,'IFB Standard','3 h + 3 h + 2 h',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(14,1,2,'T14','Evaporator Cover Test (30%, 50%, 80% & 100%)',720,720,0,0,0,'21/15 | 21/15',NULL,NULL,NULL,NULL,'Max Cooling / Low speed / Vertical lower sharp L-R','CHAMBER',1,'IFB Standard','5 + 3 + 3 + 2 h · P5',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(15,1,2,'T15','HAPT 1 (IDU/ODU DBT 27ºC/35ºC)',260,NULL,0,0,0,'27/19 | 35/24',NULL,NULL,NULL,NULL,'Normal Cooling Mode / 24ºC set / Turbo speed','CHAMBER',0,'IFB Standard','After 3.5 h manual tripping for each voltage',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(16,1,2,'T16','HAPT 2 (IDU/ODU DBT 32ºC/48ºC)',330,NULL,0,0,0,'32/23 | 48/29',NULL,NULL,NULL,NULL,'Normal Cooling Mode / 24ºC set / Turbo speed','CHAMBER',0,'IFB Standard','After 3.5 h manual tripping for each voltage',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(17,1,2,'T17','HAPT 3 (IDU/ODU DBT 35ºC/45ºC)',330,NULL,0,0,0,'35/24 | 45/27',NULL,NULL,NULL,NULL,'Normal Cooling Mode / 24ºC set / Turbo speed','CHAMBER',0,'IFB Standard','After 3.5 h manual tripping for each voltage',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(18,1,2,'T18','HAPT 4 (IDU/ODU DBT 35ºC/53ºC)',330,NULL,0,0,0,'35/24 | 53/30',32.0,19.0,50.0,24.0,'Max Cooling /High Speed','CHAMBER',0,'IFB Standard','After 3.5 h manual tripping for each voltage',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(19,1,2,'T19','HAPT 5 (IDU/ODU DBT 40ºC/58ºC)',230,NULL,0,0,0,'40/27 | 58/32',NULL,NULL,NULL,NULL,'Normal Cooling Mode / 24ºC set / Turbo speed','CHAMBER',0,'IFB Standard','After 3.5 h manual tripping for each voltage',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(20,1,3,'T20','High Ambient Test @55ºC 195V & 265V (single rotary comp.)',330,330,0,0,0,'32/23 | 55/32',28.0,15.0,28.0,15.0,'Max Cooling /High Speed','CHAMBER',1,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(21,1,3,'T21','High Ambient Test @58ºC 195V & 265V (twin rotary comp.)',330,330,0,0,0,'32/23 | 58/32',21.0,15.0,21.0,NULL,'fan speed low/ Max Cooling','CHAMBER',1,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(22,1,3,'T22','High Temperature & High Humidity Test',450,NULL,0,0,0,'32/27 | 35/24',NULL,NULL,NULL,NULL,'Max Cooling Mode / Low speed','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(23,1,3,'T23','Accelerated Sweat Test',330,NULL,0,0,0,'32/27 | 35/24',25.0,NULL,25.0,NULL,'Max Cooling Mode / Low speed','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(24,1,3,'T24','Normal Sweat Test',330,NULL,0,0,0,'27/24 | 27/24',32.0,23.0,48.0,29.0,'Max Cooling /High Speed','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(25,1,3,'T25','Freeze Up Test (Drip Test) (BIS)',330,NULL,0,0,0,'21/15 | 21/15',32.0,23.0,48.0,29.0,'Max Cooling /High Speed','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(26,1,4,'T26','Noise Test (Psy. Chamber) (BIS)',390,NULL,0,0,0,'27/19 | 35/24',32.0,23.0,50.0,30.0,'Max Cooling /High Speed','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(27,1,4,'T27','Structure and Tube Vibration',2310,NULL,0,0,0,'27/19 | 35/24',35.0,27.0,36.0,27.0,'Max Cooling /High Speed','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(28,1,4,'T28','Noise Test (Anechoic Lab)',0,NULL,0,0,0,'27/19 | 35/24',35.0,24.0,18.0,12.0,'Max Cooling/ 2 hrs high & 1 hr low fan speed','EXTERNAL_LAB',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(29,1,4,'T29','Shipping Test (Compression / Vibration / Bevel / Drop / Rolling)',0,NULL,0,0,0,'Ambient',21.0,15.0,1.0,1.0,'Fan Speed High/ Max Heating','EXTERNAL_LAB',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(30,1,4,'T30','Safety Test (HVIR)',90,NULL,0,0,0,'Ambient',27.0,19.0,24.0,18.0,'Fan Speed High/ Max Heaing','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(31,1,4,'T31','EMI / EMC Test',0,NULL,0,0,0,'Ambient',7.0,6.0,NULL,NULL,'Fan Speed High/ Max Heaing','EXTERNAL_LAB',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(32,1,4,'T32','Motor Temperature Rise Test',270,NULL,0,0,0,'27/19 | 35/24',20.0,15.0,7.0,6.0,'Fan Speed High/ Stand. Heating','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(33,1,4,'T33','Rain Test',0,NULL,0,0,0,'Ambient',20.0,15.0,7.0,6.0,'Fan speed High & Low/ Max Heating','EXTERNAL_LAB',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(34,1,4,'T34','Fan Lock Test',180,NULL,0,0,0,'27/19 | 35/24',27.0,19.0,24.0,18.0,'Fan speed High / Max Heating','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(35,1,4,'T35','Freeze Up Test (Air Blockage Test) (BIS)',330,NULL,0,0,0,'21/15 | 21/15',32.0,23.0,NULL,NULL,'Fan Speed High/ Max Cooling','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(36,1,4,'T36','PL Check List',45,NULL,0,0,0,'Ambient',28.0,19.0,28.0,19.0,'Fan Speed High/ Temp- 16°','OFFLINE_BENCH',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(37,1,5,'T37','Remote Signal Test',45,NULL,0,0,0,'Ambient',32.0,23.0,32.0,23.0,'Fan Speed High/ Temp- 16°','OFFLINE_BENCH',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(38,1,5,'T38','Voltage Variation Test (Lower Side)',510,NULL,0,0,0,'32/23 | 48/29',20.0,19.0,20.0,16.0,'Fan Speed High/ Max Cooling','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(39,1,5,'T39','Voltage Variation Test (Higher Side)',480,NULL,0,0,0,'32/23 | 48/29',NULL,NULL,NULL,NULL,'Voltage variac sweep','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(40,1,5,'T40','Tripping Voltage Check',270,NULL,0,0,0,'32/23 | 48/29',NULL,NULL,NULL,NULL,'Voltage step down','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(41,1,5,'T41','PCB Temp Rise 195V & 265V',360,NULL,0,0,0,'32/23 | 48/29',NULL,NULL,NULL,NULL,'Max Cooling','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(42,1,5,'T42','Max Cooling Test 195V, 265V & 230V',510,NULL,0,0,0,'32/23 | 48/29',NULL,NULL,NULL,NULL,'Max Cooling','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(43,1,5,'T43','Cooling 4 Point Test B',270,NULL,0,0,0,'27/19 | 35/24',NULL,NULL,NULL,NULL,'Test Mode','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(44,1,5,'T44','Cooling 4 Point Test A',270,NULL,0,0,0,'27/19 | 35/24',NULL,NULL,NULL,NULL,'Test Mode','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(45,1,2,'T45','Auto Defrost Test',450,NULL,0,0,0,'20/15 | 2/1',NULL,NULL,NULL,NULL,'Heating Mode','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(46,1,2,'T46','Heating Condenser Blockage Test',330,NULL,0,0,0,'20/15 | 7/6',NULL,NULL,NULL,NULL,'Heating Mode / Blocked','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(47,1,2,'T47','Heating Low Performance Test',270,NULL,0,0,0,'20/15 | -7/-8',NULL,NULL,NULL,NULL,'Heating Mode','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(48,1,2,'T48','Heating Standard Test',270,NULL,0,0,0,'20/15 | 7/6',NULL,NULL,NULL,NULL,'Heating Mode','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(49,1,2,'T49','Heating Voltage Change',390,NULL,0,0,0,'20/15 | 7/6',NULL,NULL,NULL,NULL,'Voltage variation','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(50,1,5,'T50','Printing Content',0,NULL,0,0,0,'Ambient',NULL,NULL,NULL,NULL,'Visual','OFFLINE_BENCH',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(51,1,2,'T51','Line Assembly Performance Test',390,NULL,0,0,0,'Ambient',NULL,NULL,NULL,NULL,'Line check','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(52,1,5,'T52','Product Usability Test',1440,NULL,0,0,0,'Ambient',NULL,NULL,NULL,NULL,'Ergonomics','OFFLINE_BENCH',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(53,1,5,'T53','Hybrid Function Test',420,NULL,0,0,0,'27/19 | 35/24',NULL,NULL,NULL,NULL,'Multi-mode switch','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(54,1,5,'T54','Self Clean Function Test',150,NULL,0,0,0,'Ambient',NULL,NULL,NULL,NULL,'Self-clean mode','CHAMBER',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL),(55,1,5,'T55','Voice Control Test',30,NULL,0,0,0,'Ambient',NULL,NULL,NULL,NULL,'Acoustic / Voice recognition','OFFLINE_BENCH',0,'IFB Standard','',1,'2026-11-21 12:05:02',1,'2026-11-23 15:35:12',NULL,NULL,NULL);
/*!40000 ALTER TABLE `test_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_raw_file`
--

DROP TABLE IF EXISTS `test_raw_file`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_raw_file` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `request_item_id` bigint unsigned NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_size_bytes` bigint unsigned NOT NULL,
  `mime_type` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'text/csv',
  `checksum_sha256` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_file_item` (`request_item_id`,`active`),
  CONSTRAINT `fk_trf_item` FOREIGN KEY (`request_item_id`) REFERENCES `test_request_item` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_raw_file`
--

LOCK TABLES `test_raw_file` WRITE;
/*!40000 ALTER TABLE `test_raw_file` DISABLE KEYS */;
/*!40000 ALTER TABLE `test_raw_file` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_request`
--

DROP TABLE IF EXISTS `test_request`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_request` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lab_id` bigint unsigned NOT NULL,
  `request_no` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `request_date` datetime NOT NULL,
  `requestor_id` bigint unsigned NOT NULL,
  `criticality` enum('Low','Medium','High','Urgent') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Medium',
  `is_advance_request` tinyint(1) NOT NULL DEFAULT '0',
  `ar_details_completed` tinyint(1) NOT NULL DEFAULT '0',
  `ar_notify_method` enum('manual','auto') COLLATE utf8mb4_unicode_ci DEFAULT 'manual',
  `ar_notify_days` smallint unsigned DEFAULT NULL,
  `ar_notified_at` datetime DEFAULT NULL,
  `need_by_date` date DEFAULT NULL,
  `submission_type` enum('product','part') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'product',
  `model_id` bigint unsigned DEFAULT NULL,
  `rd_approver_id` bigint unsigned DEFAULT NULL,
  `sample_count` int unsigned NOT NULL DEFAULT '1',
  `product_make` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT 'IFB',
  `reservation_no` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reservation_date` date DEFAULT NULL,
  `sample_posting` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `event_type` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DV (Design)',
  `event_other` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `change_desc` text COLLATE utf8mb4_unicode_ci,
  `special_instruction` text COLLATE utf8mb4_unicode_ci,
  `standard_ref` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IFB Standard',
  `purpose` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `additional_details` text COLLATE utf8mb4_unicode_ci,
  `full_loaded` enum('YES','NO') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'YES',
  `full_loaded_remarks` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `state` enum('DRAFT','PENDING','RETURNED','REJECTED','APPROVED','RECEIVED','REAPPROVAL','SCHEDULED','IN_TESTING','TESTS_DONE','REPORT_PENDING','CLOSED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
  `received_at` datetime DEFAULT NULL,
  `received_by` bigint unsigned DEFAULT NULL,
  `receive_remarks` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `closed_at` datetime DEFAULT NULL,
  `force_closed` tinyint(1) NOT NULL DEFAULT '0',
  `force_close_reason` text COLLATE utf8mb4_unicode_ci,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lab_request_no` (`lab_id`,`request_no`,`active`),
  KEY `idx_req_lookup` (`lab_id`,`state`,`active`),
  KEY `idx_req_user` (`requestor_id`,`active`),
  KEY `idx_req_model` (`model_id`,`active`),
  KEY `fk_tr_receiver` (`received_by`),
  CONSTRAINT `fk_tr_lab` FOREIGN KEY (`lab_id`) REFERENCES `lab_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tr_model` FOREIGN KEY (`model_id`) REFERENCES `product_model` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tr_receiver` FOREIGN KEY (`received_by`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tr_user` FOREIGN KEY (`requestor_id`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_request`
--

LOCK TABLES `test_request` WRITE;
/*!40000 ALTER TABLE `test_request` DISABLE KEYS */;
/*!40000 ALTER TABLE `test_request` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_request_item`
--

DROP TABLE IF EXISTS `test_request_item`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_request_item` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `request_id` bigint unsigned NOT NULL,
  `test_id` bigint unsigned NOT NULL,
  `ikit_length` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '3.0m',
  `status` enum('unscheduled','scheduled','inprogress','ended','done') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unscheduled',
  `assigned_tech_id` bigint unsigned DEFAULT NULL,
  `technician_remark` enum('OK','NG') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `technician_notes` text COLLATE utf8mb4_unicode_ci,
  `measured_summary` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `decision` enum('OK','NG') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `decision_comment` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `decided_by` bigint unsigned DEFAULT NULL,
  `decided_at` datetime DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_tri_req` (`request_id`),
  UNIQUE KEY `uk_req_test` (`request_id`,`test_id`,`ikit_length`,`active`),
  KEY `idx_item_status` (`request_id`,`status`,`active`),
  KEY `fk_tri_test` (`test_id`),
  KEY `fk_tri_tech` (`assigned_tech_id`),
  KEY `fk_tri_decider` (`decided_by`),
  CONSTRAINT `fk_tri_decider` FOREIGN KEY (`decided_by`) REFERENCES `user_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tri_req` FOREIGN KEY (`request_id`) REFERENCES `test_request` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_tri_tech` FOREIGN KEY (`assigned_tech_id`) REFERENCES `user_master` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_tri_test` FOREIGN KEY (`test_id`) REFERENCES `test_master` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_request_item`
--

LOCK TABLES `test_request_item` WRITE;
/*!40000 ALTER TABLE `test_request_item` DISABLE KEYS */;
/*!40000 ALTER TABLE `test_request_item` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_request_part`
--

DROP TABLE IF EXISTS `test_request_part`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_request_part` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `request_id` bigint unsigned NOT NULL,
  `part_no` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `part_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sample_qty` int unsigned NOT NULL DEFAULT '1',
  `is_reserved` enum('Yes','No') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'No',
  `supplier_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `supplier_location` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_req_part` (`request_id`,`active`),
  CONSTRAINT `fk_trp_req` FOREIGN KEY (`request_id`) REFERENCES `test_request` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_request_part`
--

LOCK TABLES `test_request_part` WRITE;
/*!40000 ALTER TABLE `test_request_part` DISABLE KEYS */;
/*!40000 ALTER TABLE `test_request_part` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_request_serial`
--

DROP TABLE IF EXISTS `test_request_serial`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_request_serial` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `request_id` bigint unsigned NOT NULL,
  `unit_type` enum('IDU','ODU','OTHER') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IDU',
  `serial_no` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_req_serial` (`request_id`,`unit_type`,`serial_no`,`active`),
  KEY `idx_serial_search` (`serial_no`),
  CONSTRAINT `fk_trs_req` FOREIGN KEY (`request_id`) REFERENCES `test_request` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_request_serial`
--

LOCK TABLES `test_request_serial` WRITE;
/*!40000 ALTER TABLE `test_request_serial` DISABLE KEYS */;
/*!40000 ALTER TABLE `test_request_serial` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_result_template`
--

DROP TABLE IF EXISTS `test_result_template`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_result_template` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `test_id` bigint unsigned NOT NULL,
  `item_kind` enum('FIELD','IMAGE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'FIELD',
  `item_key` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `item_label` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `data_type` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'number',
  `is_required` tinyint(1) NOT NULL DEFAULT '1',
  `min_val` decimal(12,4) DEFAULT NULL,
  `max_val` decimal(12,4) DEFAULT NULL,
  `spec_key` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_test_item_key` (`test_id`,`item_key`),
  CONSTRAINT `fk_trt_test` FOREIGN KEY (`test_id`) REFERENCES `test_master` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_result_template`
--

LOCK TABLES `test_result_template` WRITE;
/*!40000 ALTER TABLE `test_result_template` DISABLE KEYS */;
INSERT INTO `test_result_template` VALUES (1,1,'FIELD','FL','Full-load cooling capacity','W','number',1,NULL,NULL,'FL',1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(2,1,'FIELD','FLP','Full-load power consumption','W','number',1,NULL,NULL,'PC',1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(3,1,'FIELD','HL','Half-load cooling capacity','W','number',1,NULL,NULL,'HL',1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(4,1,'FIELD','HLP','Half-load power consumption','W','number',1,NULL,NULL,NULL,1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(5,1,'FIELD','ISEER','ISEER','Wh/Wh','number',1,NULL,NULL,'ISEER',1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(6,1,'FIELD','CSEC','CSEC','kWh/yr','number',1,NULL,NULL,'CSEC',1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(7,1,'FIELD','PF','Power factor',NULL,'number',1,0.0000,1.0000,NULL,1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(8,1,'IMAGE','sw','Controller software screenshot',NULL,'image',1,NULL,NULL,NULL,1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(9,1,'IMAGE','pcv','PCV graph',NULL,'image',1,NULL,NULL,NULL,1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(10,1,'IMAGE','tc','TC graph',NULL,'image',1,NULL,NULL,NULL,1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL),(11,1,'IMAGE','lab','Lab-condition graph',NULL,'image',1,NULL,NULL,NULL,1,'2026-11-23 15:35:12',1,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `test_result_template` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_master`
--

DROP TABLE IF EXISTS `user_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_master` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `employee_code` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(25) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `department` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `last_login_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned DEFAULT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` bigint unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `deleted_by` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_emp` (`employee_code`,`active`),
  UNIQUE KEY `uk_user_email` (`email`,`active`),
  KEY `idx_user_dept` (`department`,`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_master`
--

LOCK TABLES `user_master` WRITE;
/*!40000 ALTER TABLE `user_master` DISABLE KEYS */;
INSERT INTO `user_master` VALUES (1,'10010082','Urvesh Vernekar','urvesh_vernekar@ifbglobal.com','$2b$10$7WmELUimwK5wLjxydCm/sOT3lY3g7YZnR2EEfPcRJ1i1a.39RqwX2','+91 98220 00000','IIOT',1,NULL,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(2,'10007532','Gaurav Guleria','gaurav_guleria@ifbglobal.com','$2b$10$sQfERuzmscJskUDDFDnif.Bdz7xDaySgFP6mGBZEHtcNhQm1OAiMu','+91 98220 10001','Quality Assurance',1,NULL,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(3,'10010834','Rohit Hadapad','rohit_hadapad@ifbglobal.com','$2b$10$sQfERuzmscJskUDDFDnif.Bdz7xDaySgFP6mGBZEHtcNhQm1OAiMu','+91 98220 10002','DQA Lab',1,NULL,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(4,'10008904','Sanket Shetkar','sanket_shetkar@ifbglobal.com','$2b$10$sQfERuzmscJskUDDFDnif.Bdz7xDaySgFP6mGBZEHtcNhQm1OAiMu','+91 98220 10003','DQA Lab',1,NULL,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(5,'20000001','R&D User','rnd_user@example.com','$2b$10$sQfERuzmscJskUDDFDnif.Bdz7xDaySgFP6mGBZEHtcNhQm1OAiMu','+91 98220 20001','R&D – Design',1,NULL,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(6,'20000002','Logistics User','logistics_user@example.com','$2b$10$sQfERuzmscJskUDDFDnif.Bdz7xDaySgFP6mGBZEHtcNhQm1OAiMu','+91 98220 20002','Logistics & Stores',1,NULL,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(7,'20000003','Lab User','lab_user@example.com','$2b$10$sQfERuzmscJskUDDFDnif.Bdz7xDaySgFP6mGBZEHtcNhQm1OAiMu','+91 98220 20003','DQA Lab',1,NULL,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(8,'20000004','Inspection User','inspection_user@example.com','$2b$10$sQfERuzmscJskUDDFDnif.Bdz7xDaySgFP6mGBZEHtcNhQm1OAiMu','+91 98220 20004','Quality Inspection',1,NULL,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL),(9,'20000005','Requestor User','requestor_user@example.com','$2b$10$sQfERuzmscJskUDDFDnif.Bdz7xDaySgFP6mGBZEHtcNhQm1OAiMu','+91 98220 20005','R&D – Project Engineering',1,NULL,'2026-11-21 12:05:02',1,'2026-11-21 12:05:02',NULL,NULL,NULL);
/*!40000 ALTER TABLE `user_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_notification`
--

DROP TABLE IF EXISTS `user_notification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_notification` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `notif_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `route_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `read_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notif_user` (`user_id`,`is_read`,`created_at`),
  CONSTRAINT `fk_un_user` FOREIGN KEY (`user_id`) REFERENCES `user_master` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_notification`
--

LOCK TABLES `user_notification` WRITE;
/*!40000 ALTER TABLE `user_notification` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_notification` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `vw_active_test_requests`
--

DROP TABLE IF EXISTS `vw_active_test_requests`;
/*!50001 DROP VIEW IF EXISTS `vw_active_test_requests`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_active_test_requests` AS SELECT 
 1 AS `request_id`,
 1 AS `lab_id`,
 1 AS `lab_code`,
 1 AS `request_no`,
 1 AS `request_date`,
 1 AS `criticality`,
 1 AS `state`,
 1 AS `need_by_date`,
 1 AS `submission_type`,
 1 AS `model_code`,
 1 AS `model_name`,
 1 AS `part_name`,
 1 AS `requestor_name`,
 1 AS `requestor_dept`,
 1 AS `event_type`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_calendar_gantt_feed`
--

DROP TABLE IF EXISTS `vw_calendar_gantt_feed`;
/*!50001 DROP VIEW IF EXISTS `vw_calendar_gantt_feed`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_calendar_gantt_feed` AS SELECT 
 1 AS `block_id`,
 1 AS `lab_id`,
 1 AS `lab_code`,
 1 AS `facility_id`,
 1 AS `facility_code`,
 1 AS `block_kind`,
 1 AS `title`,
 1 AS `planned_start`,
 1 AS `planned_end`,
 1 AS `actual_start`,
 1 AS `actual_end`,
 1 AS `status`,
 1 AS `is_locked`,
 1 AS `technician_name`,
 1 AS `request_no`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_executive_kpi_summary`
--

DROP TABLE IF EXISTS `vw_executive_kpi_summary`;
/*!50001 DROP VIEW IF EXISTS `vw_executive_kpi_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_executive_kpi_summary` AS SELECT 
 1 AS `lab_id`,
 1 AS `lab_code`,
 1 AS `lab_name`,
 1 AS `total_requests_ytd`,
 1 AS `completed_requests_ytd`,
 1 AS `avg_turnaround_days`,
 1 AS `open_ncrs`,
 1 AS `total_delay_hours`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_lab_master_overview`
--

DROP TABLE IF EXISTS `vw_lab_master_overview`;
/*!50001 DROP VIEW IF EXISTS `vw_lab_master_overview`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_lab_master_overview` AS SELECT 
 1 AS `lab_id`,
 1 AS `lab_code`,
 1 AS `lab_name`,
 1 AS `division`,
 1 AS `location`,
 1 AS `incharge_name`,
 1 AS `incharge_email`,
 1 AS `total_facilities`,
 1 AS `active_test_requests`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_live_facility_status`
--

DROP TABLE IF EXISTS `vw_live_facility_status`;
/*!50001 DROP VIEW IF EXISTS `vw_live_facility_status`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_live_facility_status` AS SELECT 
 1 AS `lab_id`,
 1 AS `lab_code`,
 1 AS `facility_id`,
 1 AS `facility_code`,
 1 AS `facility_name`,
 1 AS `block_id`,
 1 AS `block_status`,
 1 AS `request_no`,
 1 AS `model_code`,
 1 AS `model_name`,
 1 AS `test_name`,
 1 AS `technician_name`,
 1 AS `planned_start`,
 1 AS `planned_end`,
 1 AS `actual_start`,
 1 AS `elapsed_minutes`,
 1 AS `total_delay_minutes`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_model_parametric_trends`
--

DROP TABLE IF EXISTS `vw_model_parametric_trends`;
/*!50001 DROP VIEW IF EXISTS `vw_model_parametric_trends`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_model_parametric_trends` AS SELECT 
 1 AS `trend_id`,
 1 AS `lab_id`,
 1 AS `lab_code`,
 1 AS `model_code`,
 1 AS `model_name`,
 1 AS `param_key`,
 1 AS `measured_value`,
 1 AS `baseline_val`,
 1 AS `rated_min`,
 1 AS `rated_max`,
 1 AS `variance_from_baseline`,
 1 AS `tested_at`,
 1 AS `request_no`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_ncr_management_summary`
--

DROP TABLE IF EXISTS `vw_ncr_management_summary`;
/*!50001 DROP VIEW IF EXISTS `vw_ncr_management_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_ncr_management_summary` AS SELECT 
 1 AS `ncr_id`,
 1 AS `lab_id`,
 1 AS `lab_code`,
 1 AS `ncr_no`,
 1 AS `request_no`,
 1 AS `model_name`,
 1 AS `severity`,
 1 AS `ncr_source`,
 1 AS `title`,
 1 AS `status`,
 1 AS `responsible_person`,
 1 AS `target_closure_date`,
 1 AS `created_at`,
 1 AS `closed_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_pending_approvals_inbox`
--

DROP TABLE IF EXISTS `vw_pending_approvals_inbox`;
/*!50001 DROP VIEW IF EXISTS `vw_pending_approvals_inbox`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_pending_approvals_inbox` AS SELECT 
 1 AS `approval_id`,
 1 AS `lab_id`,
 1 AS `lab_code`,
 1 AS `request_id`,
 1 AS `request_no`,
 1 AS `approval_stage`,
 1 AS `cycle_number`,
 1 AS `role_code`,
 1 AS `approver_id`,
 1 AS `approver_name`,
 1 AS `requestor_name`,
 1 AS `model_name`,
 1 AS `criticality`,
 1 AS `request_date`*/;
SET character_set_client = @saved_cs_client;

--
-- Dumping routines for database 'lab_db'
--
/*!50003 DROP PROCEDURE IF EXISTS `sp_allot_schedule_block` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`iotacuser`@`%` PROCEDURE `sp_allot_schedule_block`(
    IN p_request_item_id BIGINT UNSIGNED,
    IN p_facility_id BIGINT UNSIGNED,
    IN p_planned_start DATETIME,
    IN p_technician_id BIGINT UNSIGNED,
    IN p_mode ENUM('auto','manual'),
    OUT p_block_id BIGINT UNSIGNED,
    OUT p_planned_end DATETIME
)
BEGIN
    DECLARE v_req_id BIGINT UNSIGNED;
    DECLARE v_test_id BIGINT UNSIGNED;
    DECLARE v_lab_id BIGINT UNSIGNED;
    DECLARE v_test_name VARCHAR(150);
    DECLARE v_tot_min INT UNSIGNED;
    DECLARE v_overlap_count INT DEFAULT 0;

    SELECT tri.request_id, tri.test_id, tr.lab_id, tm.test_name,
           (tm.run_minutes + tm.install_minutes + tm.condition_minutes + tm.buffer_minutes)
    INTO v_req_id, v_test_id, v_lab_id, v_test_name, v_tot_min
    FROM test_request_item tri
    JOIN test_request tr ON tri.request_id = tr.id
    JOIN test_master tm ON tri.test_id = tm.id
    WHERE tri.id = p_request_item_id AND tri.active = 1;

    IF v_req_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Test item not found';
    END IF;

    SET p_planned_end = DATE_ADD(p_planned_start, INTERVAL v_tot_min MINUTE);

    -- Check collision on facility
    SELECT COUNT(*) INTO v_overlap_count
    FROM schedule_block
    WHERE facility_id = p_facility_id AND active = 1
      AND status NOT IN ('completed','cancelled')
      AND planned_start < p_planned_end AND planned_end > p_planned_start;

    IF v_overlap_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Facility slot collision detected';
    END IF;

    INSERT INTO schedule_block (
        lab_id, facility_id, block_kind, request_item_id, title,
        planned_start, planned_end, base_end, status, technician_id, scheduling_mode, created_by
    ) VALUES (
        v_lab_id, p_facility_id, 'test', p_request_item_id, v_test_name,
        p_planned_start, p_planned_end, p_planned_end, 'planned', p_technician_id, p_mode, p_technician_id
    );

    SET p_block_id = LAST_INSERT_ID();

    UPDATE test_request_item
    SET status = 'scheduled', assigned_tech_id = p_technician_id, updated_by = p_technician_id
    WHERE id = p_request_item_id;

    UPDATE test_request
    SET state = 'SCHEDULED', updated_by = p_technician_id
    WHERE id = v_req_id AND state = 'RECEIVED';
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_complete_test_execution` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'IGNORE_SPACE,ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`iotacuser`@`%` PROCEDURE `sp_complete_test_execution`(IN p_block_id BIGINT UNSIGNED, IN p_technician_id BIGINT UNSIGNED, IN p_remark ENUM('OK','NG'), IN p_measured_summary VARCHAR(100), IN p_notes TEXT)
BEGIN DECLARE v_item_id BIGINT UNSIGNED; DECLARE v_req_id BIGINT UNSIGNED; DECLARE v_remaining INT; SELECT request_item_id INTO v_item_id FROM schedule_block WHERE id = p_block_id; UPDATE schedule_block SET status = 'completed', actual_end = COALESCE(actual_end, NOW()), updated_by = p_technician_id WHERE id = p_block_id; IF v_item_id IS NOT NULL THEN UPDATE test_request_item SET status = 'done', technician_remark = p_remark, measured_summary = p_measured_summary, technician_notes = p_notes, updated_by = p_technician_id WHERE id = v_item_id; SELECT request_id INTO v_req_id FROM test_request_item WHERE id = v_item_id; SELECT COUNT(*) INTO v_remaining FROM test_request_item WHERE request_id = v_req_id AND status != 'done' AND active = 1; IF v_remaining = 0 THEN UPDATE test_request SET state = 'TESTS_DONE', updated_by = p_technician_id WHERE id = v_req_id; END IF; END IF; END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_create_test_request` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`iotacuser`@`%` PROCEDURE `sp_create_test_request`(
    IN p_lab_id BIGINT UNSIGNED,
    IN p_requestor_id BIGINT UNSIGNED,
    IN p_criticality ENUM('Low','Medium','High','Urgent'),
    IN p_need_by_date DATE,
    IN p_submission_type ENUM('product','part'),
    IN p_model_id BIGINT UNSIGNED,
    IN p_reservation_no VARCHAR(50),
    IN p_event_type VARCHAR(60),
    IN p_change_desc TEXT,
    IN p_special_instruction TEXT,
    IN p_purpose VARCHAR(255),
    IN p_full_loaded ENUM('YES','NO'),
    IN p_is_draft TINYINT(1),
    OUT p_request_id BIGINT UNSIGNED,
    OUT p_request_no VARCHAR(40)
)
BEGIN
    DECLARE v_lab_code VARCHAR(20);
    DECLARE v_seq INT UNSIGNED DEFAULT 1;
    DECLARE v_state VARCHAR(20);
    DECLARE v_curr_date DATE;

    SET v_curr_date = CURDATE();

    SELECT lab_code INTO v_lab_code FROM lab_master WHERE id = p_lab_id AND active = 1;
    IF v_lab_code IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid laboratory identifier';
    END IF;

    -- Sequence increment
    INSERT INTO app_sequence (lab_code, prefix, current_val, fiscal_date)
    VALUES (v_lab_code, 'DQA', 1, v_curr_date)
    ON DUPLICATE KEY UPDATE current_val = current_val + 1, id = LAST_INSERT_ID(id);

    SELECT current_val INTO v_seq FROM app_sequence WHERE lab_code = v_lab_code AND prefix = 'DQA' AND fiscal_date = v_curr_date;

    SET p_request_no = CONCAT(v_lab_code, '/AC/', DATE_FORMAT(NOW(), '%d%m%y'), '/', LPAD(v_seq, 5, '0'));
    SET v_state = IF(p_is_draft = 1, 'DRAFT', 'PENDING');

    INSERT INTO test_request (
        lab_id, request_no, request_date, requestor_id, criticality, need_by_date,
        submission_type, model_id, reservation_no, event_type, change_desc,
        special_instruction, purpose, full_loaded, state, created_by
    ) VALUES (
        p_lab_id, p_request_no, NOW(), p_requestor_id, p_criticality, p_need_by_date,
        p_submission_type, p_model_id, p_reservation_no, p_event_type, p_change_desc,
        p_special_instruction, p_purpose, p_full_loaded, v_state, p_requestor_id
    );

    SET p_request_id = LAST_INSERT_ID();

    -- Log to audit
    INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, created_at)
    VALUES (p_lab_id, p_requestor_id, IF(p_is_draft = 1, 'DRAFT_CREATED', 'REQUEST_SUBMITTED'), 'test_request', p_request_id, p_request_no, NOW());
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_evaluate_request_approval` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'IGNORE_SPACE,ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`iotacuser`@`%` PROCEDURE `sp_evaluate_request_approval`(
    IN p_approval_id BIGINT UNSIGNED,
    IN p_approver_id BIGINT UNSIGNED,
    IN p_decision ENUM('approved','returned','rejected'),
    IN p_comment TEXT
)
BEGIN
    DECLARE v_req_id BIGINT UNSIGNED;
    DECLARE v_pending_count INT;
    DECLARE v_stage VARCHAR(20);
    DECLARE v_lab_id BIGINT UNSIGNED;
    DECLARE v_req_no VARCHAR(40);
    DECLARE v_current_state VARCHAR(40);

    SELECT request_id, approval_stage INTO v_req_id, v_stage
    FROM request_approval_history
    WHERE id = p_approval_id AND decision = 'pending' AND active = 1;

    IF v_req_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Approval record not found or already processed';
    END IF;

    SELECT lab_id, request_no, state INTO v_lab_id, v_req_no, v_current_state 
    FROM test_request WHERE id = v_req_id;

    IF v_current_state NOT IN ('PENDING', 'REAPPROVAL', 'REPORT_PENDING') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Requisition is not in an approvable state';
    END IF;

    UPDATE request_approval_history
    SET decision = p_decision, comment = p_comment, action_timestamp = NOW(), updated_by = p_approver_id
    WHERE id = p_approval_id;

    IF p_decision = 'returned' THEN
        UPDATE test_request SET state = 'RETURNED', updated_by = p_approver_id WHERE id = v_req_id;
        UPDATE request_approval_history
        SET active = 0, updated_by = p_approver_id, updated_at = NOW()
        WHERE request_id = v_req_id AND approval_stage = v_stage AND decision = 'pending' AND id != p_approval_id;
    ELSEIF p_decision = 'rejected' THEN
        UPDATE test_request SET state = 'REJECTED', updated_by = p_approver_id WHERE id = v_req_id;
        UPDATE request_approval_history
        SET active = 0, updated_by = p_approver_id, updated_at = NOW()
        WHERE request_id = v_req_id AND approval_stage = v_stage AND decision = 'pending' AND id != p_approval_id;
    ELSEIF p_decision = 'approved' THEN
        SELECT COUNT(*) INTO v_pending_count
        FROM request_approval_history
        WHERE request_id = v_req_id AND approval_stage = v_stage AND decision = 'pending' AND active = 1;

        IF v_pending_count = 0 THEN
            IF v_stage = 'reapproval' OR v_current_state = 'REAPPROVAL' THEN
                UPDATE test_request SET state = 'RECEIVED', updated_by = p_approver_id WHERE id = v_req_id;
            ELSEIF v_stage = 'request' THEN
                UPDATE test_request SET state = 'APPROVED', updated_by = p_approver_id WHERE id = v_req_id;
            ELSEIF v_stage = 'report' THEN
                UPDATE test_request SET state = 'CLOSED', closed_at = NOW(), updated_by = p_approver_id WHERE id = v_req_id;
            END IF;
        END IF;
    END IF;

    INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
    VALUES (v_lab_id, p_approver_id, CONCAT('APPROVAL_', UPPER(p_decision)), 'test_request', v_req_id, v_req_no, JSON_OBJECT('decision', p_decision, 'comment', p_comment), NOW());
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_evaluate_test_decision` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`iotacuser`@`%` PROCEDURE `sp_evaluate_test_decision`(
    IN p_request_item_id BIGINT UNSIGNED,
    IN p_incharge_user_id BIGINT UNSIGNED,
    IN p_decision ENUM('OK','NG'),
    IN p_comment VARCHAR(255)
)
BEGIN
    UPDATE test_request_item
    SET decision = p_decision, decision_comment = p_comment,
        decided_by = p_incharge_user_id, decided_at = NOW(), updated_by = p_incharge_user_id
    WHERE id = p_request_item_id AND status = 'done';
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_log_test_delay` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`iotacuser`@`%` PROCEDURE `sp_log_test_delay`(
    IN p_block_id BIGINT UNSIGNED,
    IN p_delay_reason VARCHAR(60),
    IN p_delay_minutes INT UNSIGNED,
    IN p_notes TEXT,
    IN p_logged_by BIGINT UNSIGNED
)
BEGIN
    DECLARE v_fac_id BIGINT UNSIGNED;
    DECLARE v_old_end DATETIME;
    DECLARE v_new_end DATETIME;

    SELECT facility_id, planned_end INTO v_fac_id, v_old_end
    FROM schedule_block WHERE id = p_block_id AND active = 1;

    IF v_fac_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Schedule block not found';
    END IF;

    SET v_new_end = DATE_ADD(v_old_end, INTERVAL p_delay_minutes MINUTE);

    INSERT INTO schedule_delay_log (block_id, delay_reason, delay_minutes, notes, logged_at, logged_by, created_by)
    VALUES (p_block_id, p_delay_reason, p_delay_minutes, p_notes, NOW(), p_logged_by, p_logged_by);

    UPDATE schedule_block
    SET planned_end = v_new_end, status = 'delayed', updated_by = p_logged_by
    WHERE id = p_block_id;

    -- Shift downstream blocks on same facility
    UPDATE schedule_block
    SET planned_start = DATE_ADD(planned_start, INTERVAL p_delay_minutes MINUTE),
        planned_end = DATE_ADD(planned_end, INTERVAL p_delay_minutes MINUTE),
        updated_by = p_logged_by
    WHERE facility_id = v_fac_id AND id != p_block_id AND status = 'planned'
      AND planned_start >= v_old_end AND active = 1;
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_publish_final_report` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`iotacuser`@`%` PROCEDURE `sp_publish_final_report`(
    IN p_request_id BIGINT UNSIGNED,
    IN p_published_by BIGINT UNSIGNED,
    IN p_file_name VARCHAR(255),
    IN p_file_path VARCHAR(500),
    IN p_file_size BIGINT UNSIGNED,
    IN p_summary TEXT,
    OUT p_library_id BIGINT UNSIGNED
)
BEGIN
    DECLARE v_lab_id BIGINT UNSIGNED;
    DECLARE v_model_id BIGINT UNSIGNED;
    DECLARE v_tot_tests SMALLINT UNSIGNED;
    DECLARE v_ng_tests SMALLINT UNSIGNED;

    SELECT lab_id, model_id INTO v_lab_id, v_model_id FROM test_request WHERE id = p_request_id;
    SELECT COUNT(*), COUNT(CASE WHEN decision = 'NG' THEN 1 END)
    INTO v_tot_tests, v_ng_tests
    FROM test_request_item WHERE request_id = p_request_id AND active = 1;

    INSERT INTO report_library_entry (
        lab_id, request_id, model_id, file_name, file_path, file_size_bytes,
        summary, total_tests, ng_tests, published_at, published_by, created_by
    ) VALUES (
        v_lab_id, p_request_id, v_model_id, p_file_name, p_file_path, p_file_size,
        p_summary, v_tot_tests, v_ng_tests, NOW(), p_published_by, p_published_by
    );

    SET p_library_id = LAST_INSERT_ID();

    UPDATE test_request SET state = 'CLOSED', closed_at = NOW(), updated_by = p_published_by WHERE id = p_request_id;
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_receive_sample` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`iotacuser`@`%` PROCEDURE `sp_receive_sample`(
    IN p_request_id BIGINT UNSIGNED,
    IN p_incharge_user_id BIGINT UNSIGNED,
    IN p_remarks VARCHAR(255)
)
BEGIN
    DECLARE v_curr_state VARCHAR(20);
    DECLARE v_lab_id BIGINT UNSIGNED;
    DECLARE v_req_no VARCHAR(40);

    SELECT state, lab_id, request_no INTO v_curr_state, v_lab_id, v_req_no
    FROM test_request WHERE id = p_request_id AND active = 1;

    IF v_curr_state != 'APPROVED' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only approved test requests can have samples received';
    END IF;

    UPDATE test_request
    SET state = 'RECEIVED', received_at = NOW(), received_by = p_incharge_user_id,
        receive_remarks = p_remarks, updated_by = p_incharge_user_id
    WHERE id = p_request_id;

    INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, created_at)
    VALUES (v_lab_id, p_incharge_user_id, 'SAMPLE_RECEIVED', 'test_request', p_request_id, v_req_no, NOW());
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Current Database: `lab_db`
--

USE `lab_db`;

--
-- Final view structure for view `vw_active_test_requests`
--

/*!50001 DROP VIEW IF EXISTS `vw_active_test_requests`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`iotacuser`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `vw_active_test_requests` AS select `tr`.`id` AS `request_id`,`tr`.`lab_id` AS `lab_id`,`lm`.`lab_code` AS `lab_code`,`tr`.`request_no` AS `request_no`,`tr`.`request_date` AS `request_date`,`tr`.`criticality` AS `criticality`,`tr`.`state` AS `state`,`tr`.`need_by_date` AS `need_by_date`,`tr`.`submission_type` AS `submission_type`,`pm`.`model_code` AS `model_code`,`pm`.`model_name` AS `model_name`,`trp`.`part_name` AS `part_name`,`req`.`full_name` AS `requestor_name`,`req`.`department` AS `requestor_dept`,`tr`.`event_type` AS `event_type` from ((((`test_request` `tr` join `lab_master` `lm` on((`tr`.`lab_id` = `lm`.`id`))) join `user_master` `req` on((`tr`.`requestor_id` = `req`.`id`))) left join `product_model` `pm` on((`tr`.`model_id` = `pm`.`id`))) left join `test_request_part` `trp` on(((`tr`.`id` = `trp`.`request_id`) and (`trp`.`active` = 1)))) where (`tr`.`active` = 1) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_calendar_gantt_feed`
--

/*!50001 DROP VIEW IF EXISTS `vw_calendar_gantt_feed`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`iotacuser`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `vw_calendar_gantt_feed` AS select `sb`.`id` AS `block_id`,`sb`.`lab_id` AS `lab_id`,`lm`.`lab_code` AS `lab_code`,`sb`.`facility_id` AS `facility_id`,`lf`.`facility_code` AS `facility_code`,`sb`.`block_kind` AS `block_kind`,`sb`.`title` AS `title`,`sb`.`planned_start` AS `planned_start`,`sb`.`planned_end` AS `planned_end`,`sb`.`actual_start` AS `actual_start`,`sb`.`actual_end` AS `actual_end`,`sb`.`status` AS `status`,`sb`.`is_locked` AS `is_locked`,`tech`.`full_name` AS `technician_name`,`tr`.`request_no` AS `request_no` from (((((`schedule_block` `sb` join `lab_facility` `lf` on(((`sb`.`facility_id` = `lf`.`id`) and (`lf`.`active` = 1)))) join `lab_master` `lm` on((`sb`.`lab_id` = `lm`.`id`))) left join `test_request_item` `tri` on((`sb`.`request_item_id` = `tri`.`id`))) left join `test_request` `tr` on((`tri`.`request_id` = `tr`.`id`))) left join `user_master` `tech` on((`sb`.`technician_id` = `tech`.`id`))) where (`sb`.`active` = 1) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_executive_kpi_summary`
--

/*!50001 DROP VIEW IF EXISTS `vw_executive_kpi_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`iotacuser`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `vw_executive_kpi_summary` AS select `lm`.`id` AS `lab_id`,`lm`.`lab_code` AS `lab_code`,`lm`.`lab_name` AS `lab_name`,count(distinct `tr`.`id`) AS `total_requests_ytd`,count(distinct (case when (`tr`.`state` = 'CLOSED') then `tr`.`id` end)) AS `completed_requests_ytd`,round(avg((case when (`tr`.`closed_at` is not null) then (to_days(`tr`.`closed_at`) - to_days(`tr`.`request_date`)) end)),1) AS `avg_turnaround_days`,count(distinct (case when (`ncr`.`status` <> 'Closed') then `ncr`.`id` end)) AS `open_ncrs`,round((coalesce(sum(`sdl`.`delay_minutes`),0) / 60.0),1) AS `total_delay_hours` from ((((`lab_master` `lm` left join `test_request` `tr` on(((`lm`.`id` = `tr`.`lab_id`) and (`tr`.`active` = 1) and (year(`tr`.`request_date`) = year(curdate()))))) left join `ncr_record` `ncr` on(((`lm`.`id` = `ncr`.`lab_id`) and (`ncr`.`active` = 1)))) left join `schedule_block` `sb` on(((`lm`.`id` = `sb`.`lab_id`) and (`sb`.`active` = 1)))) left join `schedule_delay_log` `sdl` on(((`sb`.`id` = `sdl`.`block_id`) and (`sdl`.`active` = 1)))) where (`lm`.`active` = 1) group by `lm`.`id`,`lm`.`lab_code`,`lm`.`lab_name` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_lab_master_overview`
--

/*!50001 DROP VIEW IF EXISTS `vw_lab_master_overview`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`iotacuser`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `vw_lab_master_overview` AS select `lm`.`id` AS `lab_id`,`lm`.`lab_code` AS `lab_code`,`lm`.`lab_name` AS `lab_name`,`lm`.`division` AS `division`,`lm`.`location` AS `location`,`um`.`full_name` AS `incharge_name`,`um`.`email` AS `incharge_email`,count(distinct `lf`.`id`) AS `total_facilities`,count(distinct `tr`.`id`) AS `active_test_requests` from (((`lab_master` `lm` left join `user_master` `um` on((`lm`.`incharge_user_id` = `um`.`id`))) left join `lab_facility` `lf` on(((`lm`.`id` = `lf`.`lab_id`) and (`lf`.`active` = 1)))) left join `test_request` `tr` on(((`lm`.`id` = `tr`.`lab_id`) and (`tr`.`state` in ('SCHEDULED','IN_TESTING','TESTS_DONE')) and (`tr`.`active` = 1)))) where (`lm`.`active` = 1) group by `lm`.`id`,`lm`.`lab_code`,`lm`.`lab_name`,`lm`.`division`,`lm`.`location`,`um`.`full_name`,`um`.`email` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_live_facility_status`
--

/*!50001 DROP VIEW IF EXISTS `vw_live_facility_status`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`iotacuser`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `vw_live_facility_status` AS select `lf`.`lab_id` AS `lab_id`,`lm`.`lab_code` AS `lab_code`,`lf`.`id` AS `facility_id`,`lf`.`facility_code` AS `facility_code`,`lf`.`facility_name` AS `facility_name`,`sb`.`id` AS `block_id`,`sb`.`status` AS `block_status`,`tr`.`request_no` AS `request_no`,`pm`.`model_code` AS `model_code`,`pm`.`model_name` AS `model_name`,`tm`.`test_name` AS `test_name`,`um`.`full_name` AS `technician_name`,`sb`.`planned_start` AS `planned_start`,`sb`.`planned_end` AS `planned_end`,`sb`.`actual_start` AS `actual_start`,timestampdiff(MINUTE,`sb`.`actual_start`,now()) AS `elapsed_minutes`,coalesce(sum(`sdl`.`delay_minutes`),0) AS `total_delay_minutes` from (((((((((`lab_facility` `lf` join `lab_master` `lm` on((`lf`.`lab_id` = `lm`.`id`))) left join (select `schedule_block`.`facility_id` AS `facility_id`,max(`schedule_block`.`id`) AS `active_block_id` from `schedule_block` where ((`schedule_block`.`status` = 'inprogress') and (`schedule_block`.`active` = 1)) group by `schedule_block`.`facility_id`) `latest_block` on((`lf`.`id` = `latest_block`.`facility_id`))) left join `schedule_block` `sb` on((`latest_block`.`active_block_id` = `sb`.`id`))) left join `test_request_item` `tri` on(((`sb`.`request_item_id` = `tri`.`id`) and (`tri`.`active` = 1)))) left join `test_request` `tr` on(((`tri`.`request_id` = `tr`.`id`) and (`tr`.`active` = 1)))) left join `product_model` `pm` on((`tr`.`model_id` = `pm`.`id`))) left join `test_master` `tm` on((`tri`.`test_id` = `tm`.`id`))) left join `user_master` `um` on((`sb`.`technician_id` = `um`.`id`))) left join `schedule_delay_log` `sdl` on(((`sb`.`id` = `sdl`.`block_id`) and (`sdl`.`active` = 1)))) where (`lf`.`active` = 1) group by `lf`.`lab_id`,`lm`.`lab_code`,`lf`.`id`,`lf`.`facility_code`,`lf`.`facility_name`,`sb`.`id`,`sb`.`status`,`tr`.`request_no`,`pm`.`model_code`,`pm`.`model_name`,`tm`.`test_name`,`um`.`full_name`,`sb`.`planned_start`,`sb`.`planned_end`,`sb`.`actual_start` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_model_parametric_trends`
--

/*!50001 DROP VIEW IF EXISTS `vw_model_parametric_trends`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`iotacuser`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `vw_model_parametric_trends` AS select `mtr`.`id` AS `trend_id`,`mtr`.`lab_id` AS `lab_id`,`lm`.`lab_code` AS `lab_code`,`pm`.`model_code` AS `model_code`,`pm`.`model_name` AS `model_name`,`mtr`.`param_key` AS `param_key`,`mtr`.`measured_value` AS `measured_value`,`msb`.`baseline_val` AS `baseline_val`,`msb`.`rated_min` AS `rated_min`,`msb`.`rated_max` AS `rated_max`,round((`mtr`.`measured_value` - `msb`.`baseline_val`),2) AS `variance_from_baseline`,`mtr`.`tested_at` AS `tested_at`,`tr`.`request_no` AS `request_no` from (((((`model_trend_record` `mtr` join `product_model` `pm` on((`mtr`.`model_id` = `pm`.`id`))) join `lab_master` `lm` on((`mtr`.`lab_id` = `lm`.`id`))) left join `test_request_item` `tri` on((`mtr`.`request_item_id` = `tri`.`id`))) left join `test_request` `tr` on((`tri`.`request_id` = `tr`.`id`))) left join `model_spec_baseline` `msb` on(((`pm`.`id` = `msb`.`model_id`) and (`mtr`.`param_key` = `msb`.`param_key`) and (`msb`.`active` = 1)))) where (`mtr`.`active` = 1) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_ncr_management_summary`
--

/*!50001 DROP VIEW IF EXISTS `vw_ncr_management_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`iotacuser`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `vw_ncr_management_summary` AS select `ncr`.`id` AS `ncr_id`,`ncr`.`lab_id` AS `lab_id`,`lm`.`lab_code` AS `lab_code`,`ncr`.`ncr_no` AS `ncr_no`,`tr`.`request_no` AS `request_no`,`pm`.`model_name` AS `model_name`,`ncr`.`severity` AS `severity`,`ncr`.`ncr_source` AS `ncr_source`,`ncr`.`title` AS `title`,`ncr`.`status` AS `status`,`resp`.`full_name` AS `responsible_person`,`ncr`.`target_closure_date` AS `target_closure_date`,`ncr`.`created_at` AS `created_at`,`ncr`.`closed_at` AS `closed_at` from ((((`ncr_record` `ncr` join `lab_master` `lm` on((`ncr`.`lab_id` = `lm`.`id`))) join `test_request` `tr` on((`ncr`.`request_id` = `tr`.`id`))) join `product_model` `pm` on((`tr`.`model_id` = `pm`.`id`))) left join `user_master` `resp` on((`ncr`.`responsible_user_id` = `resp`.`id`))) where (`ncr`.`active` = 1) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_pending_approvals_inbox`
--

/*!50001 DROP VIEW IF EXISTS `vw_pending_approvals_inbox`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`iotacuser`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `vw_pending_approvals_inbox` AS select `rah`.`id` AS `approval_id`,`tr`.`lab_id` AS `lab_id`,`lm`.`lab_code` AS `lab_code`,`tr`.`id` AS `request_id`,`tr`.`request_no` AS `request_no`,`rah`.`approval_stage` AS `approval_stage`,`rah`.`cycle_number` AS `cycle_number`,`rah`.`role_code` AS `role_code`,`rah`.`approver_id` AS `approver_id`,`app`.`full_name` AS `approver_name`,`req`.`full_name` AS `requestor_name`,`pm`.`model_name` AS `model_name`,`tr`.`criticality` AS `criticality`,`tr`.`request_date` AS `request_date` from (((((`request_approval_history` `rah` join `test_request` `tr` on(((`rah`.`request_id` = `tr`.`id`) and (`tr`.`active` = 1) and (`tr`.`state` in ('PENDING','REAPPROVAL','REPORT_PENDING'))))) join `lab_master` `lm` on((`tr`.`lab_id` = `lm`.`id`))) join `user_master` `req` on((`tr`.`requestor_id` = `req`.`id`))) join `user_master` `app` on((`rah`.`approver_id` = `app`.`id`))) left join `product_model` `pm` on((`tr`.`model_id` = `pm`.`id`))) where ((`rah`.`decision` = 'pending') and (`rah`.`active` = 1)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-30  9:32:36
