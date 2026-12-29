-- Demo PostgreSQL 19 | catalogue, inventory and migrations | no account data
BEGIN;

--
-- PostgreSQL database dump
--


-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: kieu_giao_dich_kho; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.kieu_giao_dich_kho AS ENUM (
    'IMPORT',
    'EXPORT',
    'ADJUSTMENT',
    'RETURN'
);


--
-- Name: kieu_trang_thai_don_hang; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.kieu_trang_thai_don_hang AS ENUM (
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPING',
    'DELIVERED',
    'CANCELLED'
);


--
-- Name: kieu_trang_thai_hoa_don; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.kieu_trang_thai_hoa_don AS ENUM (
    'DRAFT',
    'ISSUED',
    'CANCELLED'
);


--
-- Name: kieu_vai_tro; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.kieu_vai_tro AS ENUM (
    'ADMIN',
    'STAFF'
);


--
-- Name: loai_giam_gia; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.loai_giam_gia AS ENUM (
    'PERCENTAGE',
    'FIXED_AMOUNT'
);


--
-- Name: phuong_thuc_thanh_toan; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.phuong_thuc_thanh_toan AS ENUM (
    'COD',
    'BANK_TRANSFER',
    'ONLINE',
    'PAYOS'
);


--
-- Name: trang_thai_thanh_toan; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.trang_thai_thanh_toan AS ENUM (
    'UNPAID',
    'PAID',
    'FAILED',
    'REFUNDED'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: bien_the_san_pham; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bien_the_san_pham (
    id bigint NOT NULL,
    id_san_pham bigint NOT NULL,
    ma_sku character varying NOT NULL,
    ten_bien_the character varying NOT NULL,
    don_vi_tinh character varying NOT NULL,
    huong_vi character varying,
    khoi_luong_gram numeric,
    the_tich_ml numeric,
    so_luong_dong_goi integer DEFAULT 1 NOT NULL,
    gia_ban_le numeric NOT NULL,
    gia_khuyen_mai numeric,
    so_luong_ton integer DEFAULT 0 NOT NULL,
    nguong_ton_thap integer DEFAULT 5 NOT NULL,
    dang_hoat_dong boolean DEFAULT true NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    quy_cach_dong_goi character varying,
    gia_thung numeric,
    gia_ban_le_chua_vat numeric,
    ma_vach character varying(13),
    chieu_dai_thung_cm numeric(7,1),
    chieu_rong_thung_cm numeric(7,1),
    chieu_cao_thung_cm numeric(7,1),
    khoi_luong_uoc_tinh boolean DEFAULT false NOT NULL,
    CONSTRAINT bien_the_san_pham_chieu_cao_thung_cm_check CHECK ((chieu_cao_thung_cm > (0)::numeric)),
    CONSTRAINT bien_the_san_pham_chieu_dai_thung_cm_check CHECK ((chieu_dai_thung_cm > (0)::numeric)),
    CONSTRAINT bien_the_san_pham_chieu_rong_thung_cm_check CHECK ((chieu_rong_thung_cm > (0)::numeric)),
    CONSTRAINT bien_the_san_pham_gia_ban_le_check CHECK ((gia_ban_le > (0)::numeric)),
    CONSTRAINT bien_the_san_pham_gia_thung_check CHECK ((gia_thung > (0)::numeric)),
    CONSTRAINT bien_the_san_pham_khoi_luong_gram_check CHECK ((khoi_luong_gram > (0)::numeric)),
    CONSTRAINT bien_the_san_pham_nguong_ton_thap_check CHECK ((nguong_ton_thap >= 0)),
    CONSTRAINT bien_the_san_pham_so_luong_dong_goi_check CHECK ((so_luong_dong_goi > 0)),
    CONSTRAINT bien_the_san_pham_so_luong_ton_check CHECK ((so_luong_ton >= 0)),
    CONSTRAINT bien_the_san_pham_the_tich_ml_check CHECK ((the_tich_ml > (0)::numeric))
);


--
-- Name: bien_the_san_pham_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.bien_the_san_pham ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.bien_the_san_pham_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: cache; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cache (
    key character varying(255) NOT NULL,
    value text NOT NULL,
    expiration integer NOT NULL
);


--
-- Name: cache_locks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cache_locks (
    key character varying(255) NOT NULL,
    owner character varying(255) NOT NULL,
    expiration integer NOT NULL
);


--
-- Name: chi_tiet_don_hang; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chi_tiet_don_hang (
    id bigint NOT NULL,
    id_don_hang bigint NOT NULL,
    id_bien_the bigint NOT NULL,
    ten_san_pham character varying NOT NULL,
    ten_bien_the character varying NOT NULL,
    ma_sku character varying NOT NULL,
    don_vi_tinh character varying NOT NULL,
    so_luong integer NOT NULL,
    don_gia numeric NOT NULL,
    thanh_tien numeric GENERATED ALWAYS AS (((so_luong)::numeric * don_gia)) STORED,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    so_luong_quy_doi integer DEFAULT 1 NOT NULL,
    CONSTRAINT chi_tiet_don_hang_don_gia_check CHECK ((don_gia >= (0)::numeric)),
    CONSTRAINT chi_tiet_don_hang_so_luong_check CHECK ((so_luong > 0)),
    CONSTRAINT chi_tiet_don_hang_so_luong_quy_doi_check CHECK ((so_luong_quy_doi > 0))
);


--
-- Name: chi_tiet_don_hang_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.chi_tiet_don_hang ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.chi_tiet_don_hang_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: chi_tiet_gio_hang; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chi_tiet_gio_hang (
    id bigint NOT NULL,
    id_gio_hang bigint NOT NULL,
    id_bien_the bigint NOT NULL,
    so_luong integer DEFAULT 1 NOT NULL,
    don_vi_tinh character varying NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chi_tiet_gio_hang_don_vi_tinh_check CHECK (((don_vi_tinh)::text = ANY ((ARRAY['LE'::character varying, 'THUNG'::character varying])::text[]))),
    CONSTRAINT chi_tiet_gio_hang_so_luong_check CHECK ((so_luong > 0))
);


--
-- Name: chi_tiet_gio_hang_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.chi_tiet_gio_hang ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.chi_tiet_gio_hang_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: chi_tiet_hoa_don; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chi_tiet_hoa_don (
    id bigint NOT NULL,
    id_hoa_don bigint NOT NULL,
    id_chi_tiet_don_hang bigint NOT NULL,
    ten_san_pham character varying NOT NULL,
    ten_bien_the character varying NOT NULL,
    don_vi_tinh character varying NOT NULL,
    so_luong integer NOT NULL,
    don_gia_chua_thue numeric NOT NULL,
    tien_giam_gia numeric DEFAULT 0 NOT NULL,
    thue_suat numeric NOT NULL,
    tien_truoc_thue numeric GENERATED ALWAYS AS ((((so_luong)::numeric * don_gia_chua_thue) - tien_giam_gia)) STORED NOT NULL,
    tien_thue numeric GENERATED ALWAYS AS (round((((((so_luong)::numeric * don_gia_chua_thue) - tien_giam_gia) * thue_suat) / (100)::numeric), 0)) STORED NOT NULL,
    thanh_tien numeric GENERATED ALWAYS AS (((((so_luong)::numeric * don_gia_chua_thue) - tien_giam_gia) + round((((((so_luong)::numeric * don_gia_chua_thue) - tien_giam_gia) * thue_suat) / (100)::numeric), 0))) STORED NOT NULL,
    CONSTRAINT chi_tiet_hoa_don_check CHECK ((tien_giam_gia <= ((so_luong)::numeric * don_gia_chua_thue))),
    CONSTRAINT chi_tiet_hoa_don_don_gia_chua_thue_check CHECK ((don_gia_chua_thue >= (0)::numeric)),
    CONSTRAINT chi_tiet_hoa_don_so_luong_check CHECK ((so_luong > 0)),
    CONSTRAINT chi_tiet_hoa_don_thue_suat_check CHECK (((thue_suat >= (0)::numeric) AND (thue_suat <= (100)::numeric))),
    CONSTRAINT chi_tiet_hoa_don_tien_giam_gia_check CHECK ((tien_giam_gia >= (0)::numeric))
);


--
-- Name: chi_tiet_hoa_don_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.chi_tiet_hoa_don ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.chi_tiet_hoa_don_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: danh_gia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.danh_gia (
    id bigint NOT NULL,
    id_khach_hang bigint NOT NULL,
    id_san_pham bigint NOT NULL,
    so_sao smallint NOT NULL,
    noi_dung text,
    trang_thai boolean DEFAULT true NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT danh_gia_so_sao_check CHECK (((so_sao >= 1) AND (so_sao <= 5)))
);


--
-- Name: danh_gia_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.danh_gia ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.danh_gia_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: danh_muc; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.danh_muc (
    id bigint NOT NULL,
    id_danh_muc_cha bigint,
    ten character varying NOT NULL,
    duong_dan character varying NOT NULL,
    mo_ta text,
    url_hinh_anh text,
    thu_tu integer DEFAULT 0 NOT NULL,
    dang_hoat_dong boolean DEFAULT true NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: danh_muc_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.danh_muc ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.danh_muc_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: dia_chi_khach_hang; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dia_chi_khach_hang (
    id bigint NOT NULL,
    id_khach_hang bigint NOT NULL,
    ten_nguoi_nhan character varying NOT NULL,
    so_dien_thoai character varying NOT NULL,
    dia_chi text NOT NULL,
    la_mac_dinh boolean DEFAULT false NOT NULL,
    ghn_province_id integer,
    ghn_ward_id integer,
    tinh_thanh character varying(255),
    phuong_xa character varying(255),
    CONSTRAINT dia_chi_khach_hang_ghn_province_id_check CHECK ((ghn_province_id > 0)),
    CONSTRAINT dia_chi_khach_hang_ghn_ward_id_check CHECK ((ghn_ward_id > 0))
);


--
-- Name: dia_chi_khach_hang_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.dia_chi_khach_hang ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.dia_chi_khach_hang_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: don_hang; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.don_hang (
    id bigint NOT NULL,
    ma_don_hang character varying NOT NULL,
    id_khach_hang bigint,
    id_khuyen_mai bigint,
    ma_khuyen_mai character varying,
    ten_khach_hang character varying NOT NULL,
    sdt_khach_hang character varying NOT NULL,
    email_khach_hang character varying,
    dia_chi_giao_hang text NOT NULL,
    tinh_thanh character varying,
    phuong_xa character varying,
    ghi_chu_khach_hang text,
    tien_hang numeric DEFAULT 0 NOT NULL,
    phi_van_chuyen numeric DEFAULT 0 NOT NULL,
    tien_giam_gia numeric DEFAULT 0 NOT NULL,
    tong_tien numeric GENERATED ALWAYS AS (((tien_hang + phi_van_chuyen) - tien_giam_gia)) STORED,
    phuong_thuc_thanh_toan public.phuong_thuc_thanh_toan DEFAULT 'COD'::public.phuong_thuc_thanh_toan NOT NULL,
    trang_thai_thanh_toan public.trang_thai_thanh_toan DEFAULT 'UNPAID'::public.trang_thai_thanh_toan NOT NULL,
    trang_thai public.kieu_trang_thai_don_hang DEFAULT 'PENDING'::public.kieu_trang_thai_don_hang NOT NULL,
    ngay_xac_nhan timestamp with time zone,
    ngay_giao timestamp with time zone,
    ngay_huy timestamp with time zone,
    ly_do_huy text,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    ghn_province_id integer,
    ghn_ward_id integer,
    ghn_service_type_id integer,
    ghn_order_code character varying(50),
    ghn_weight_gram integer,
    ghn_insurance_value bigint,
    ghn_cod_value bigint,
    ghn_total_fee bigint,
    ngay_thanh_toan timestamp(0) with time zone,
    id_khuyen_mai_van_chuyen bigint,
    ma_khuyen_mai_van_chuyen character varying(50),
    tien_giam_van_chuyen bigint DEFAULT '0'::bigint NOT NULL,
    CONSTRAINT don_hang_ghn_cod_value_check CHECK ((ghn_cod_value >= 0)),
    CONSTRAINT don_hang_ghn_insurance_value_check CHECK ((ghn_insurance_value >= 0)),
    CONSTRAINT don_hang_ghn_province_id_check CHECK ((ghn_province_id > 0)),
    CONSTRAINT don_hang_ghn_service_type_id_check CHECK ((ghn_service_type_id > 0)),
    CONSTRAINT don_hang_ghn_total_fee_check CHECK ((ghn_total_fee >= 0)),
    CONSTRAINT don_hang_ghn_ward_id_check CHECK ((ghn_ward_id > 0)),
    CONSTRAINT don_hang_ghn_weight_gram_check CHECK ((ghn_weight_gram > 0)),
    CONSTRAINT don_hang_phi_van_chuyen_check CHECK ((phi_van_chuyen >= (0)::numeric)),
    CONSTRAINT don_hang_sdt_khach_hang_check CHECK (((sdt_khach_hang)::text ~ '^0[0-9]{9}$'::text)),
    CONSTRAINT don_hang_tien_hang_check CHECK ((tien_hang >= (0)::numeric))
);


--
-- Name: don_hang_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.don_hang ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.don_hang_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: failed_jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.failed_jobs (
    id bigint NOT NULL,
    uuid character varying(255) NOT NULL,
    connection text NOT NULL,
    queue text NOT NULL,
    payload text NOT NULL,
    exception text NOT NULL,
    failed_at timestamp(0) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: failed_jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.failed_jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: failed_jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.failed_jobs_id_seq OWNED BY public.failed_jobs.id;


--
-- Name: giao_dich_kho; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.giao_dich_kho (
    id bigint NOT NULL,
    id_bien_the bigint NOT NULL,
    id_lo_hang bigint,
    id_quan_tri_vien bigint,
    id_don_hang bigint,
    loai_giao_dich public.kieu_giao_dich_kho NOT NULL,
    so_luong_thay_doi integer NOT NULL,
    ton_truoc integer NOT NULL,
    ton_sau integer NOT NULL,
    ghi_chu text,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT giao_dich_kho_so_luong_thay_doi_check CHECK ((so_luong_thay_doi <> 0))
);


--
-- Name: giao_dich_kho_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.giao_dich_kho ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.giao_dich_kho_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: giao_dich_thanh_toan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.giao_dich_thanh_toan (
    id bigint NOT NULL,
    id_thanh_toan bigint NOT NULL,
    ma_giao_dich character varying(255) NOT NULL,
    so_tien bigint NOT NULL,
    ngay_giao_dich timestamp(0) with time zone NOT NULL,
    ngay_tao timestamp(0) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT giao_dich_thanh_toan_so_tien_check CHECK ((so_tien > 0))
);


--
-- Name: giao_dich_thanh_toan_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.giao_dich_thanh_toan_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: giao_dich_thanh_toan_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.giao_dich_thanh_toan_id_seq OWNED BY public.giao_dich_thanh_toan.id;


--
-- Name: gio_hang; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gio_hang (
    id bigint NOT NULL,
    id_khach_hang bigint NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: gio_hang_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.gio_hang ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.gio_hang_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: hinh_anh_san_pham; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hinh_anh_san_pham (
    id bigint NOT NULL,
    id_san_pham bigint NOT NULL,
    url_hinh_anh text NOT NULL,
    van_ban_thay_the character varying,
    la_anh_chinh boolean DEFAULT false NOT NULL,
    thu_tu integer DEFAULT 0 NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: hinh_anh_san_pham_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.hinh_anh_san_pham ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.hinh_anh_san_pham_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: hoa_don; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hoa_don (
    id bigint NOT NULL,
    id_don_hang bigint NOT NULL,
    id_quan_tri_vien bigint,
    so_hoa_don character varying,
    trang_thai public.kieu_trang_thai_hoa_don DEFAULT 'DRAFT'::public.kieu_trang_thai_hoa_don NOT NULL,
    ngay_phat_hanh timestamp with time zone,
    ten_nguoi_mua character varying NOT NULL,
    ma_so_thue_nguoi_mua character varying,
    dia_chi_nguoi_mua text,
    email_nguoi_mua character varying,
    ten_nguoi_ban character varying NOT NULL,
    ma_so_thue_nguoi_ban character varying,
    dia_chi_nguoi_ban text NOT NULL,
    tien_hang_chua_thue numeric NOT NULL,
    tien_giam_gia numeric DEFAULT 0 NOT NULL,
    phi_van_chuyen_chua_thue numeric DEFAULT 0 NOT NULL,
    tien_thue_van_chuyen numeric DEFAULT 0 NOT NULL,
    tong_tien_thue numeric NOT NULL,
    tong_thanh_toan numeric GENERATED ALWAYS AS ((((tien_hang_chua_thue - tien_giam_gia) + phi_van_chuyen_chua_thue) + tong_tien_thue)) STORED NOT NULL,
    don_vi_tien_te character varying(3) DEFAULT 'VND'::character varying NOT NULL,
    ngay_huy timestamp with time zone,
    ly_do_huy text,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hoa_don_check CHECK ((tien_giam_gia <= tien_hang_chua_thue)),
    CONSTRAINT hoa_don_check1 CHECK ((tong_tien_thue >= tien_thue_van_chuyen)),
    CONSTRAINT hoa_don_check2 CHECK (((trang_thai <> 'ISSUED'::public.kieu_trang_thai_hoa_don) OR ((so_hoa_don IS NOT NULL) AND (btrim((so_hoa_don)::text) <> ''::text) AND (ngay_phat_hanh IS NOT NULL)))),
    CONSTRAINT hoa_don_check3 CHECK (((trang_thai <> 'CANCELLED'::public.kieu_trang_thai_hoa_don) OR ((ngay_huy IS NOT NULL) AND (ly_do_huy IS NOT NULL) AND (btrim(ly_do_huy) <> ''::text)))),
    CONSTRAINT hoa_don_don_vi_tien_te_check CHECK (((don_vi_tien_te)::text = 'VND'::text)),
    CONSTRAINT hoa_don_phi_van_chuyen_chua_thue_check CHECK ((phi_van_chuyen_chua_thue >= (0)::numeric)),
    CONSTRAINT hoa_don_tien_giam_gia_check CHECK ((tien_giam_gia >= (0)::numeric)),
    CONSTRAINT hoa_don_tien_hang_chua_thue_check CHECK ((tien_hang_chua_thue >= (0)::numeric)),
    CONSTRAINT hoa_don_tien_thue_van_chuyen_check CHECK ((tien_thue_van_chuyen >= (0)::numeric)),
    CONSTRAINT hoa_don_tong_tien_thue_check CHECK ((tong_tien_thue >= (0)::numeric))
);


--
-- Name: hoa_don_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.hoa_don ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.hoa_don_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: job_batches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_batches (
    id character varying(255) NOT NULL,
    name character varying(255) NOT NULL,
    total_jobs integer NOT NULL,
    pending_jobs integer NOT NULL,
    failed_jobs integer NOT NULL,
    failed_job_ids text NOT NULL,
    options text,
    cancelled_at integer,
    created_at integer NOT NULL,
    finished_at integer
);


--
-- Name: jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jobs (
    id bigint NOT NULL,
    queue character varying(255) NOT NULL,
    payload text NOT NULL,
    attempts smallint NOT NULL,
    reserved_at integer,
    available_at integer NOT NULL,
    created_at integer NOT NULL
);


--
-- Name: jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.jobs_id_seq OWNED BY public.jobs.id;


--
-- Name: khach_hang; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.khach_hang (
    id bigint NOT NULL,
    ho_ten character varying NOT NULL,
    email character varying,
    so_dien_thoai character varying,
    mat_khau_bam character varying,
    diem_tich_luy integer DEFAULT 0 NOT NULL,
    dang_hoat_dong boolean DEFAULT true NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT khach_hang_diem_tich_luy_check CHECK ((diem_tich_luy >= 0))
);


--
-- Name: khach_hang_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.khach_hang ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.khach_hang_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: khuyen_mai; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.khuyen_mai (
    id bigint NOT NULL,
    ma character varying NOT NULL,
    ten character varying NOT NULL,
    mo_ta text,
    loai_giam_gia public.loai_giam_gia NOT NULL,
    gia_tri_giam numeric NOT NULL,
    gia_tri_don_toi_thieu numeric DEFAULT 0 NOT NULL,
    muc_giam_toi_da numeric,
    gioi_han_su_dung integer,
    so_lan_da_dung integer DEFAULT 0 NOT NULL,
    ngay_bat_dau timestamp with time zone NOT NULL,
    ngay_ket_thuc timestamp with time zone NOT NULL,
    dang_hoat_dong boolean DEFAULT true NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    pham_vi_ap_dung character varying(255) DEFAULT 'ORDER'::character varying NOT NULL,
    CONSTRAINT khuyen_mai_gia_tri_don_toi_thieu_check CHECK ((gia_tri_don_toi_thieu >= (0)::numeric)),
    CONSTRAINT khuyen_mai_gia_tri_giam_check CHECK ((gia_tri_giam > (0)::numeric)),
    CONSTRAINT khuyen_mai_muc_giam_toi_da_check CHECK ((muc_giam_toi_da > (0)::numeric)),
    CONSTRAINT khuyen_mai_pham_vi_ap_dung_check CHECK (((pham_vi_ap_dung)::text = ANY ((ARRAY['ORDER'::character varying, 'SHIPPING'::character varying])::text[])))
);


--
-- Name: khuyen_mai_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.khuyen_mai ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.khuyen_mai_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: lich_su_trang_thai_don_hang; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lich_su_trang_thai_don_hang (
    id bigint NOT NULL,
    id_don_hang bigint NOT NULL,
    id_quan_tri_vien bigint,
    trang_thai public.kieu_trang_thai_don_hang NOT NULL,
    ghi_chu text,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: lich_su_trang_thai_don_hang_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.lich_su_trang_thai_don_hang ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.lich_su_trang_thai_don_hang_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: lo_hang; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lo_hang (
    id bigint NOT NULL,
    id_bien_the bigint NOT NULL,
    ma_lo character varying NOT NULL,
    ngay_san_xuat date,
    han_su_dung date NOT NULL,
    so_luong_ban_dau integer NOT NULL,
    so_luong_con_lai integer NOT NULL,
    gia_von numeric,
    ngay_nhap timestamp with time zone DEFAULT now() NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT lo_hang_gia_von_check CHECK ((gia_von >= (0)::numeric))
);


--
-- Name: lo_hang_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.lo_hang ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.lo_hang_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.migrations (
    id integer NOT NULL,
    migration character varying(255) NOT NULL,
    batch integer NOT NULL
);


--
-- Name: migrations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.migrations_id_seq OWNED BY public.migrations.id;


--
-- Name: password_reset_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_reset_tokens (
    email character varying(255) NOT NULL,
    token character varying(255) NOT NULL,
    created_at timestamp(0) without time zone
);


--
-- Name: personal_access_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personal_access_tokens (
    id bigint NOT NULL,
    tokenable_type character varying(255) NOT NULL,
    tokenable_id bigint NOT NULL,
    name text NOT NULL,
    token character varying(64) NOT NULL,
    abilities text,
    last_used_at timestamp(0) without time zone,
    expires_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


--
-- Name: personal_access_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.personal_access_tokens_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: personal_access_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.personal_access_tokens_id_seq OWNED BY public.personal_access_tokens.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id bigint NOT NULL,
    name character varying(255) NOT NULL,
    price numeric(12,2) NOT NULL,
    quantity integer DEFAULT 0 NOT NULL,
    description text,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


--
-- Name: products_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.products_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.products_id_seq OWNED BY public.products.id;


--
-- Name: quan_tri_vien; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quan_tri_vien (
    id bigint NOT NULL,
    ten_dang_nhap character varying NOT NULL,
    mat_khau_bam character varying NOT NULL,
    ho_ten character varying NOT NULL,
    email character varying,
    vai_tro public.kieu_vai_tro DEFAULT 'ADMIN'::public.kieu_vai_tro NOT NULL,
    dang_hoat_dong boolean DEFAULT true NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT quan_tri_vien_chi_vai_tro_admin CHECK ((vai_tro = 'ADMIN'::public.kieu_vai_tro))
);


--
-- Name: quan_tri_vien_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.quan_tri_vien ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.quan_tri_vien_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: san_pham; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.san_pham (
    id bigint NOT NULL,
    id_danh_muc bigint NOT NULL,
    ten character varying NOT NULL,
    duong_dan character varying NOT NULL,
    mo_ta_ngan text,
    mo_ta text,
    thuong_hieu character varying,
    noi_bat boolean DEFAULT false NOT NULL,
    dang_hoat_dong boolean DEFAULT true NOT NULL,
    ngay_tao timestamp with time zone DEFAULT now() NOT NULL,
    ngay_cap_nhat timestamp with time zone DEFAULT now() NOT NULL,
    thanh_phan text,
    huong_dan_su_dung text
);


--
-- Name: san_pham_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.san_pham ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.san_pham_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessions (
    id character varying(255) NOT NULL,
    user_id bigint,
    ip_address character varying(45),
    user_agent text,
    payload text NOT NULL,
    last_activity integer NOT NULL
);


--
-- Name: thanh_toan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.thanh_toan (
    id bigint NOT NULL,
    id_don_hang bigint NOT NULL,
    phuong_thuc character varying(24) NOT NULL,
    ma_thanh_toan bigint NOT NULL,
    so_tien bigint NOT NULL,
    da_nhan bigint DEFAULT '0'::bigint NOT NULL,
    trang_thai character varying(255) DEFAULT 'PENDING'::character varying NOT NULL,
    payment_link_id character varying(100),
    checkout_url text,
    ma_giao_dich character varying(255),
    can_doi_soat character varying(255),
    ngay_tao timestamp(0) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    ngay_gui timestamp(0) with time zone,
    ngay_thanh_toan timestamp(0) with time zone,
    het_han_luc timestamp(0) with time zone NOT NULL,
    ngay_cap_nhat timestamp(0) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT thanh_toan_check CHECK (((so_tien > 0) AND (da_nhan >= 0) AND (((trang_thai)::text <> 'PAID'::text) OR ((ngay_thanh_toan IS NOT NULL) AND (da_nhan >= so_tien))))),
    CONSTRAINT thanh_toan_trang_thai_check CHECK (((trang_thai)::text = ANY ((ARRAY['PENDING'::character varying, 'PAID'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying, 'EXPIRED'::character varying])::text[])))
);


--
-- Name: thanh_toan_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.thanh_toan_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: thanh_toan_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.thanh_toan_id_seq OWNED BY public.thanh_toan.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    email_verified_at timestamp(0) without time zone,
    password character varying(255) NOT NULL,
    remember_token character varying(100),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: failed_jobs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.failed_jobs ALTER COLUMN id SET DEFAULT nextval('public.failed_jobs_id_seq'::regclass);


--
-- Name: giao_dich_thanh_toan id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.giao_dich_thanh_toan ALTER COLUMN id SET DEFAULT nextval('public.giao_dich_thanh_toan_id_seq'::regclass);


--
-- Name: jobs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs ALTER COLUMN id SET DEFAULT nextval('public.jobs_id_seq'::regclass);


--
-- Name: migrations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.migrations ALTER COLUMN id SET DEFAULT nextval('public.migrations_id_seq'::regclass);


--
-- Name: personal_access_tokens id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_access_tokens ALTER COLUMN id SET DEFAULT nextval('public.personal_access_tokens_id_seq'::regclass);


--
-- Name: products id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products ALTER COLUMN id SET DEFAULT nextval('public.products_id_seq'::regclass);


--
-- Name: thanh_toan id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.thanh_toan ALTER COLUMN id SET DEFAULT nextval('public.thanh_toan_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: bien_the_san_pham; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.bien_the_san_pham (id, id_san_pham, ma_sku, ten_bien_the, don_vi_tinh, huong_vi, khoi_luong_gram, the_tich_ml, so_luong_dong_goi, gia_ban_le, gia_khuyen_mai, so_luong_ton, nguong_ton_thap, dang_hoat_dong, ngay_tao, ngay_cap_nhat, quy_cach_dong_goi, gia_thung, gia_ban_le_chua_vat, ma_vach, chieu_dai_thung_cm, chieu_rong_thung_cm, chieu_cao_thung_cm, khoi_luong_uoc_tinh) OVERRIDING SYSTEM VALUE VALUES
	(4, 2, 'KN-YKT70', 'Hũ', 'Hũ', NULL, 150, NULL, 1, 38000, NULL, 26, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-16 19:13:21+00', '90 Hũ/Thùng', 3420000, 35185, '8938548844201', NULL, NULL, NULL, true),
	(33, 14, 'CYRN', 'Chén rong nho', 'Chén', 'Rong nho', 250, NULL, 1, 110000, NULL, 56, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 06:53:16+00', '45 Chén/Thùng', 4950000, 101852, '8938548844683', NULL, NULL, NULL, true),
	(26, 11, 'DT-YT800', 'Thố 800g', 'Thố', NULL, 800, NULL, 1, 1200000, NULL, 49, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 20:48:07+00', '18 Thố/Thùng', 21600000, 1111111, '8936150492261', NULL, NULL, NULL, false),
	(1, 1, 'KN-YDP70', 'Hũ 70ml', 'Hũ', NULL, 150, 70, 1, 37000, NULL, 24, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '90 Hũ/Thùng', 3330000, 34259, '8938548844140', 34.5, 29.5, 24.5, true),
	(2, 1, 'KN-YDP70L6', 'Lốc 6 hũ', 'Lốc', NULL, 950, 70, 6, 216000, NULL, 24, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '16 Lốc/Thùng', 3456000, 200000, '8938548844157', 33.5, 31.5, 23.5, true),
	(3, 1, 'KN-YDP70HQ', 'Hộp quà 6 hũ', 'Hộp', NULL, 1150, 70, 6, 240000, NULL, 26, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '8 Hộp/Thùng', 1920000, 222222, '8938548844164', 51.5, 37.5, 34.0, true),
	(5, 2, 'KN-YKT70L6', 'Lốc 6 hũ', 'Lốc', NULL, 950, NULL, 6, 228000, NULL, 25, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '16 Lốc/Thùng', 3648000, 211111, '8938548844218', NULL, NULL, NULL, true),
	(6, 3, 'KN-YKC70', 'Hũ', 'Hũ', NULL, 150, NULL, 1, 38000, NULL, 30, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '90 Hũ/Thùng', 3420000, 35185, '8938548844171', NULL, NULL, NULL, true),
	(7, 3, 'KN-YKC70L6', 'Lốc 6 hũ', 'Lốc', NULL, 950, NULL, 6, 228000, NULL, 31, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '16 Lốc/Thùng', 3648000, 211111, '8938548844188', NULL, NULL, NULL, true),
	(17, 7, 'DT-YKD70HQ', 'Hộp quà 6 hũ', 'Hộp', NULL, 1150, 70, 6, 290000, NULL, 41, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '6 Hộp/Thùng', 1740000, 268519, '8936150493220', 35.5, 35.5, 32.5, true),
	(18, 8, 'DT-YTV70', 'Hũ 70ml', 'Hũ', 'Tứ vị', 150, 70, 1, 50000, NULL, 42, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '60 Hũ/Thùng', 3000000, 46296, '8936150492391', 29.5, 23.7, 24.2, true),
	(19, 8, 'DT-YTV70L6', 'Lốc 6 hũ', 'Lốc', 'Tứ vị', 950, 70, 6, 300000, NULL, 43, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '20 Lốc/Thùng', 6000000, 277778, '8936150492407', 36.0, 32.5, 32.5, true),
	(20, 8, 'DT-YTV70HQ', 'Hộp quà 6 hũ', 'Hộp', 'Tứ vị', 1150, 70, 6, 320000, NULL, 44, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '6 Hộp/Thùng', 1920000, 296296, '8936150492537', 35.5, 35.5, 32.5, true),
	(21, 9, 'DT-YDT70', 'Hũ 70ml', 'Hũ', NULL, 150, 70, 1, 60000, NULL, 45, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '60 Hũ/Thùng', 3600000, 55556, '8936150492414', 29.5, 23.7, 24.2, true),
	(22, 9, 'DT-YDT70L6', 'Lốc 6 hũ', 'Lốc', NULL, 950, 70, 6, 360000, NULL, 46, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '20 Lốc/Thùng', 7200000, 333333, '8936150492421', 36.0, 32.5, 32.5, true),
	(23, 9, 'DT-YDT70HQ', 'Hộp quà 6 hũ', 'Hộp', NULL, 1150, 70, 6, 380000, NULL, 47, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '6 Hộp/Thùng', 2280000, 351852, '8936150492520', 35.5, 35.5, 32.5, true),
	(24, 10, 'DT-STK70', 'Hũ 70ml', 'Hũ', NULL, 150, 70, 1, 60000, NULL, 48, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '60 Hũ/Thùng', 3600000, 55556, '8936150492698', 29.5, 23.7, 24.2, true),
	(25, 10, 'DT-STK70C4', 'Khay màng co 4 hũ', 'Khay', NULL, 630, 70, 4, 230000, NULL, 49, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '27 Khay/Thùng', 6210000, 212963, '8936150493718', 34.0, 34.0, 24.5, true),
	(27, 12, 'DT-RT100', 'Túi zip 100g', 'Túi', NULL, 100, NULL, 1, 70000, NULL, 51, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '50 Túi/Thùng', 3500000, 64815, '8936150492964', 45.0, 32.0, 40.0, false),
	(28, 12, 'DT-RH100', 'Hộp 100g (5 gói)', 'Hộp', NULL, 100, NULL, 5, 85000, NULL, 52, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '60 Hộp/Thùng', 5100000, 78704, '8938505713014', 39.5, 27.0, 47.5, false),
	(29, 12, 'DT-RH240', 'Hộp 240g (12 gói)', 'Hộp', NULL, 240, NULL, 12, 190000, NULL, 53, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '40 Hộp/Thùng', 7600000, 175926, '8936150492629', 39.5, 32.0, 54.0, false),
	(34, 14, 'CYNV', 'Chén ngũ vị', 'Chén', 'Ngũ vị', 250, NULL, 1, 110000, NULL, 57, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '45 Chén/Thùng', 4950000, 101852, '8938548844676', NULL, NULL, NULL, true),
	(35, 15, 'HCYTT', 'Hộp Premium 4 chén (2 rong nho, 2 ngũ vị)', 'Hộp', NULL, 1250, NULL, 4, 600000, NULL, 59, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '6 Hộp/Thùng', 3600000, 555556, NULL, NULL, NULL, NULL, true),
	(36, 15, 'CYH4', 'Hộp cao cấp 4 chén (2 rong nho, 2 ngũ vị)', 'Hộp', NULL, 1150, NULL, 4, 480000, NULL, 60, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '6 Hộp/Thùng', 2880000, 444444, NULL, NULL, NULL, NULL, true),
	(37, 15, 'CYH2', 'Hộp 2 chén (1 rong nho, 1 ngũ vị)', 'Hộp', NULL, 600, NULL, 2, 250000, NULL, 61, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '12 Hộp/Thùng', 3000000, 231481, NULL, NULL, NULL, NULL, true),
	(38, 16, 'TM4V', 'Hộp 4 vị', 'Hộp', '4 vị', 650, NULL, 1, 216000, NULL, 62, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '12 Hộp/Thùng', 2592000, 200000, '8938548844607', 45.5, 30.5, 38.5, true),
	(39, 17, 'BJVD', 'Hộp vị dâu', 'Hộp', 'Dâu', 1200, NULL, 1, 300000, NULL, 63, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '10 Hộp/Thùng', 3000000, 277778, NULL, NULL, NULL, NULL, true),
	(40, 17, 'BJVDL', 'Hộp vị dưa lưới', 'Hộp', 'Dưa lưới', 1200, NULL, 1, 300000, NULL, 64, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '10 Hộp/Thùng', 3000000, 277778, NULL, NULL, NULL, NULL, true),
	(41, 17, 'BJVX', 'Hộp vị xoài', 'Hộp', 'Xoài', 1200, NULL, 1, 300000, NULL, 65, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '10 Hộp/Thùng', 3000000, 277778, NULL, NULL, NULL, NULL, true),
	(31, 13, 'TTRN500', '500g', 'Phần', NULL, 500, NULL, 1, 60000, NULL, 55, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-10 01:55:59.932385+00', NULL, NULL, 55556, NULL, NULL, NULL, NULL, false),
	(32, 13, 'TTRN1000', '1000g', 'Phần', NULL, 1000, NULL, 1, 120000, NULL, 56, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-10 01:55:59.932385+00', NULL, NULL, 111111, NULL, NULL, NULL, NULL, false),
	(9, 4, 'DT-YDP70C', 'Khay màng co 6 hũ', 'Khay', NULL, 930, 70, 6, 254000, NULL, 33, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '18 Khay/Thùng', 4572000, 235185, '8936150492858', 34.0, 34.0, 24.5, true),
	(10, 4, 'DT-YDP70L6', 'Lốc 6 hũ', 'Lốc', NULL, 950, 70, 6, 264000, NULL, 34, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '20 Lốc/Thùng', 5280000, 244444, '8936150492384', 36.0, 32.5, 32.5, true),
	(46, 20, 'TEST-1', 'Test-12', 'Lon', 'Ngọt', 50, 70, 3, 23000, NULL, 0, 5, true, '2026-12-11 15:55:59.809601+00', '2026-12-11 15:55:59.809601+00', 'Hộp', 60000, 20000, NULL, NULL, NULL, NULL, false),
	(8, 4, 'DT-YDP70', 'Hũ 70ml', 'Hũ', NULL, 150, 70, 1, 45000, NULL, 26, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 17:31:50+00', '60 Hũ/Thùng', 2700000, 41667, '8936150492254', 29.5, 23.7, 24.2, true),
	(11, 5, 'DT-YDP70HQ', 'Hộp quà 6 hũ', 'Hộp', NULL, 1150, 70, 6, 290000, NULL, 29, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-19 17:51:09+00', '6 Hộp/Thùng', 1740000, 268519, '8936150492285', 35.5, 35.5, 32.5, true),
	(12, 6, 'DT-YK70', 'Hũ 70ml', 'Hũ', NULL, 150, 70, 1, 46000, NULL, 36, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '60 Hũ/Thùng', 2760000, 42593, '8936150492322', 29.5, 23.7, 24.2, true),
	(13, 6, 'DT-YK70C', 'Khay màng co 6 hũ', 'Khay', NULL, 930, 70, 6, 266000, NULL, 37, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '18 Khay/Thùng', 4788000, 246296, '8936150492841', 34.0, 34.0, 24.5, true),
	(14, 6, 'DT-YK70L6', 'Lốc 6 hũ', 'Lốc', NULL, 950, 70, 6, 276000, NULL, 38, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '20 Lốc/Thùng', 5520000, 255556, '8936150492360', 36.0, 32.5, 32.5, true),
	(15, 6, 'DT-YK70HQ', 'Hộp quà 6 hũ', 'Hộp', NULL, 1150, 70, 6, 296000, NULL, 39, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '6 Hộp/Thùng', 1776000, 274074, '8936150492315', 35.5, 35.5, 32.5, true),
	(16, 7, 'DT-YKD70', 'Hũ 70ml', 'Hũ', NULL, 150, 70, 1, 45000, NULL, 40, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '60 Hũ/Thùng', 2700000, 41667, '8936150492704', 29.5, 23.7, 24.2, true),
	(30, 13, 'TTRN', 'Hộp 15 cây', 'Hộp', NULL, 330, NULL, 15, 70000, NULL, 54, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '28 Hộp/Thùng', 1960000, 64815, NULL, NULL, NULL, NULL, true),
	(42, 17, 'BJVV', 'Hộp vị vải', 'Hộp', 'Vải', 1200, NULL, 1, 300000, NULL, 66, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '10 Hộp/Thùng', 3000000, 277778, NULL, NULL, NULL, NULL, true),
	(43, 17, 'BJVVQ', 'Hộp vị việt quất', 'Hộp', 'Việt quất', 1200, NULL, 1, 300000, NULL, 67, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-17 01:42:59.040193+00', '10 Hộp/Thùng', 3000000, 277778, NULL, NULL, NULL, NULL, true),
	(47, 21, 'test-pay', 'test', 'lần', NULL, 200, NULL, 1, 1000, NULL, 86, 5, true, '2026-12-17 13:58:29.582491+00', '2026-12-17 07:51:22+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, false);


--
-- Data for Name: cache; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Data for Name: cache_locks; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: chi_tiet_don_hang; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Data for Name: chi_tiet_gio_hang; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: chi_tiet_hoa_don; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: danh_gia; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: danh_muc; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.danh_muc (id, id_danh_muc_cha, ten, duong_dan, mo_ta, url_hinh_anh, thu_tu, dang_hoat_dong, ngay_tao, ngay_cap_nhat) OVERRIDING SYSTEM VALUE VALUES
	(1, NULL, 'Yến chưng', 'yen-chung', NULL, NULL, 1, true, '2026-12-09 01:50:45.276067+00', '2026-12-09 01:50:45.276067+00'),
	(2, NULL, 'Sữa yến', 'sua-yen', NULL, NULL, 2, true, '2026-12-09 01:50:45.276067+00', '2026-12-09 01:50:45.276067+00'),
	(3, NULL, 'Yến tươi', 'yen-tuoi', NULL, NULL, 3, true, '2026-12-09 01:50:45.276067+00', '2026-12-09 01:50:45.276067+00'),
	(4, NULL, 'Rong nho', 'rong-nho', NULL, NULL, 4, true, '2026-12-09 01:50:45.276067+00', '2026-12-09 01:50:45.276067+00'),
	(5, NULL, 'Thạch rong nho', 'thach-rong-nho', NULL, NULL, 5, true, '2026-12-09 01:50:45.276067+00', '2026-12-09 01:50:45.276067+00'),
	(6, NULL, 'Chè yến', 'che-yen', NULL, NULL, 6, true, '2026-12-09 01:50:45.276067+00', '2026-12-09 01:50:45.276067+00'),
	(7, NULL, 'Nước trái cây yến sào', 'nuoc-trai-cay-yen-sao', NULL, NULL, 7, true, '2026-12-09 01:50:45.276067+00', '2026-12-09 01:50:45.276067+00'),
	(9, 8, 'Danh mục con mẫu', 'demo-fixture-danh-muc-con', NULL, NULL, 0, false, '2026-12-10 02:02:25.723745+00', '2026-12-11 08:56:48+00'),
	(8, NULL, 'Danh mục mẫu', 'demo-fixture-danh-muc', 'Danh mục dùng để kiểm thử', NULL, 0, false, '2026-12-10 02:02:25.723745+00', '2026-12-11 08:56:52+00');


--
-- Data for Name: dia_chi_khach_hang; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: don_hang; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Data for Name: failed_jobs; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Data for Name: giao_dich_kho; Type: TABLE DATA; Schema: public; Owner: -
--





--
-- Data for Name: giao_dich_thanh_toan; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: gio_hang; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: hinh_anh_san_pham; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.hinh_anh_san_pham (id, id_san_pham, url_hinh_anh, van_ban_thay_the, la_anh_chinh, thu_tu, ngay_tao) OVERRIDING SYSTEM VALUE VALUES
	(1, 1, '/image/AnhSanPham/Khanest - Tổ yến chưng đường phèn/Hũ lẻ/5.png', 'KhaNest - Yến chưng đường phèn 70ml', true, 1, '2026-12-09 02:58:41.970395+00'),
	(2, 1, '/image/AnhSanPham/Khanest - Tổ yến chưng đường phèn/Hũ lẻ/DSC01686.jpg', 'KhaNest - Yến chưng đường phèn 70ml', false, 2, '2026-12-09 02:58:41.970395+00'),
	(3, 1, '/image/AnhSanPham/Khanest - Tổ yến chưng đường phèn/Hũ lẻ/DSC09593.jpg', 'KhaNest - Yến chưng đường phèn 70ml', false, 3, '2026-12-09 02:58:41.970395+00'),
	(4, 1, '/image/AnhSanPham/Khanest - Tổ yến chưng đường phèn/Hũ lẻ/DSC09594.jpg', 'KhaNest - Yến chưng đường phèn 70ml', false, 4, '2026-12-09 02:58:41.970395+00'),
	(5, 1, '/image/AnhSanPham/Khanest - Tổ yến chưng đường phèn/Hũ lẻ/DSC09595.jpg', 'KhaNest - Yến chưng đường phèn 70ml', false, 5, '2026-12-09 02:58:41.970395+00'),
	(6, 1, '/image/AnhSanPham/Khanest - Tổ yến chưng đường phèn/Lốc/DSC01677.jpg', 'KhaNest - Yến chưng đường phèn 70ml', false, 6, '2026-12-09 02:58:41.970395+00'),
	(7, 1, '/image/AnhSanPham/Khanest - Tổ yến chưng đường phèn/Lốc/DSC01679.jpg', 'KhaNest - Yến chưng đường phèn 70ml', false, 7, '2026-12-09 02:58:41.970395+00'),
	(8, 1, '/image/AnhSanPham/Khanest - Tổ yến chưng đường phèn/Hộp quà/DSC01672.jpg', 'KhaNest - Yến chưng đường phèn 70ml', false, 8, '2026-12-09 02:58:41.970395+00'),
	(9, 1, '/image/AnhSanPham/Khanest - Tổ yến chưng đường phèn/Hộp quà/DSC01674.jpg', 'KhaNest - Yến chưng đường phèn 70ml', false, 9, '2026-12-09 02:58:41.970395+00'),
	(10, 2, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Taurin Lysine/Hũ lẻ/DSC01648.jpg', 'KhaNest - Yến chưng dành cho trẻ em Taurine + Lysine', true, 1, '2026-12-09 02:58:41.970395+00'),
	(11, 2, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Taurin Lysine/Hũ lẻ/DSC09623.jpg', 'KhaNest - Yến chưng dành cho trẻ em Taurine + Lysine', false, 2, '2026-12-09 02:58:41.970395+00'),
	(12, 2, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Taurin Lysine/Hũ lẻ/DSC09624.jpg', 'KhaNest - Yến chưng dành cho trẻ em Taurine + Lysine', false, 3, '2026-12-09 02:58:41.970395+00'),
	(13, 2, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Taurin Lysine/Hũ lẻ/DSC09625.jpg', 'KhaNest - Yến chưng dành cho trẻ em Taurine + Lysine', false, 4, '2026-12-09 02:58:41.970395+00'),
	(14, 2, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Taurin Lysine/Hũ lẻ/DSC09626.jpg', 'KhaNest - Yến chưng dành cho trẻ em Taurine + Lysine', false, 5, '2026-12-09 02:58:41.970395+00'),
	(15, 2, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Taurin Lysine/Lốc/DSC09627.jpg', 'KhaNest - Yến chưng dành cho trẻ em Taurine + Lysine', false, 6, '2026-12-09 02:58:41.970395+00'),
	(16, 2, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Taurin Lysine/Lốc/DSC09629.jpg', 'KhaNest - Yến chưng dành cho trẻ em Taurine + Lysine', false, 7, '2026-12-09 02:58:41.970395+00'),
	(17, 2, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Taurin Lysine/Lốc/DSC09631.jpg', 'KhaNest - Yến chưng dành cho trẻ em Taurine + Lysine', false, 8, '2026-12-09 02:58:41.970395+00'),
	(18, 3, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Canxi/Hũ lẻ/DSC01655.jpg', 'KhaNest - Yến chưng dành cho trẻ em Canxi', true, 1, '2026-12-09 02:58:41.970395+00'),
	(19, 3, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Canxi/Hũ lẻ/DSC09633.jpg', 'KhaNest - Yến chưng dành cho trẻ em Canxi', false, 2, '2026-12-09 02:58:41.970395+00'),
	(20, 3, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Canxi/Hũ lẻ/DSC09634.jpg', 'KhaNest - Yến chưng dành cho trẻ em Canxi', false, 3, '2026-12-09 02:58:41.970395+00'),
	(21, 3, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Canxi/Hũ lẻ/DSC09635.jpg', 'KhaNest - Yến chưng dành cho trẻ em Canxi', false, 4, '2026-12-09 02:58:41.970395+00'),
	(22, 3, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Canxi/Hũ lẻ/DSC09636.jpg', 'KhaNest - Yến chưng dành cho trẻ em Canxi', false, 5, '2026-12-09 02:58:41.970395+00'),
	(23, 3, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Canxi/Hũ lẻ/DSC09637.jpg', 'KhaNest - Yến chưng dành cho trẻ em Canxi', false, 6, '2026-12-09 02:58:41.970395+00'),
	(24, 3, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Canxi/Lốc/DSC09638.jpg', 'KhaNest - Yến chưng dành cho trẻ em Canxi', false, 7, '2026-12-09 02:58:41.970395+00'),
	(25, 3, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Canxi/Lốc/DSC09640.jpg', 'KhaNest - Yến chưng dành cho trẻ em Canxi', false, 8, '2026-12-09 02:58:41.970395+00'),
	(26, 3, '/image/AnhSanPham/TPBS Khanest -  Tổ yến chưng dành cho trẻ em Canxi/Lốc/DSC09642.jpg', 'KhaNest - Yến chưng dành cho trẻ em Canxi', false, 9, '2026-12-09 02:58:41.970395+00'),
	(27, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Hũ lẻ/DSC08847.jpg', 'DTNest - Yến chưng đường phèn 70ml', true, 1, '2026-12-09 02:58:41.970395+00'),
	(28, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Hũ lẻ/DSC08840.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 2, '2026-12-09 02:58:41.970395+00'),
	(29, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Hũ lẻ/DSC08841.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 3, '2026-12-09 02:58:41.970395+00'),
	(30, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Hũ lẻ/DSC08844.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 4, '2026-12-09 02:58:41.970395+00'),
	(31, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Hũ lẻ/DSC08857.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 5, '2026-12-09 02:58:41.970395+00'),
	(32, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Khay/DSC01657.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 6, '2026-12-09 02:58:41.970395+00'),
	(33, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Khay/DSC01658.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 7, '2026-12-09 02:58:41.970395+00'),
	(34, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Khay/DSC01660.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 8, '2026-12-09 02:58:41.970395+00'),
	(35, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Lốc/DSC08827.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 9, '2026-12-09 02:58:41.970395+00'),
	(36, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Lốc/DSC08828.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 10, '2026-12-09 02:58:41.970395+00'),
	(37, 4, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Lốc/DSC08829.jpg', 'DTNest - Yến chưng đường phèn 70ml', false, 11, '2026-12-09 02:58:41.970395+00'),
	(38, 5, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Hộp quà/DSC08831.jpg', 'DTNest - Hộp quà yến chưng đường phèn', true, 1, '2026-12-09 02:58:41.970395+00'),
	(39, 5, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Hộp quà/DSC08837.jpg', 'DTNest - Hộp quà yến chưng đường phèn', false, 2, '2026-12-09 02:58:41.970395+00'),
	(40, 5, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Hộp quà/DSC08838.jpg', 'DTNest - Hộp quà yến chưng đường phèn', false, 3, '2026-12-09 02:58:41.970395+00'),
	(41, 5, '/image/AnhSanPham/DTNEST Tổ yến chưng đường phèn/Hộp quà/DSC08839.jpg', 'DTNest - Hộp quà yến chưng đường phèn', false, 4, '2026-12-09 02:58:41.970395+00'),
	(42, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Hũ lẻ/DSC01616.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', true, 1, '2026-12-09 02:58:41.970395+00'),
	(43, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Hũ lẻ/DSC01621.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 2, '2026-12-09 02:58:41.970395+00'),
	(44, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Hũ lẻ/DSC01624.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 3, '2026-12-09 02:58:41.970395+00'),
	(45, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Hũ lẻ/DSC01626.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 4, '2026-12-09 02:58:41.970395+00'),
	(46, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Hũ lẻ/DSC09589.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 5, '2026-12-09 02:58:41.970395+00'),
	(47, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Khay/DSC01632.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 6, '2026-12-09 02:58:41.970395+00'),
	(48, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Khay/DSC01633.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 7, '2026-12-09 02:58:41.970395+00'),
	(49, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Khay/DSC01634.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 8, '2026-12-09 02:58:41.970395+00'),
	(50, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Lốc/DSC01629.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 9, '2026-12-09 02:58:41.970395+00');
INSERT INTO public.hinh_anh_san_pham (id, id_san_pham, url_hinh_anh, van_ban_thay_the, la_anh_chinh, thu_tu, ngay_tao) OVERRIDING SYSTEM VALUE VALUES
	(51, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Lốc/DSC01630.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 10, '2026-12-09 02:58:41.970395+00'),
	(52, 6, '/image/AnhSanPham/TPBS DTNEST Tổ yến chưng dành cho trẻ em/Lốc/DSC09621.jpg', 'DTNest - Yến chưng dành cho trẻ em 70ml', false, 11, '2026-12-09 02:58:41.970395+00'),
	(53, 7, '/image/AnhSanPham/DTNEST Tổ yến chưng không đường/Hũ lẻ/DSC07803.jpg', 'DTNest - Yến chưng không đường 70ml', true, 1, '2026-12-09 02:58:41.970395+00'),
	(54, 7, '/image/AnhSanPham/DTNEST Tổ yến chưng không đường/Hũ lẻ/DSC07804.jpg', 'DTNest - Yến chưng không đường 70ml', false, 2, '2026-12-09 02:58:41.970395+00'),
	(55, 7, '/image/AnhSanPham/DTNEST Tổ yến chưng không đường/Hũ lẻ/DSC07805.jpg', 'DTNest - Yến chưng không đường 70ml', false, 3, '2026-12-09 02:58:41.970395+00'),
	(56, 7, '/image/AnhSanPham/DTNEST Tổ yến chưng không đường/Hũ lẻ/DSC07806.jpg', 'DTNest - Yến chưng không đường 70ml', false, 4, '2026-12-09 02:58:41.970395+00'),
	(57, 7, '/image/AnhSanPham/DTNEST Tổ yến chưng không đường/Hũ lẻ/DSC07807.jpg', 'DTNest - Yến chưng không đường 70ml', false, 5, '2026-12-09 02:58:41.970395+00'),
	(58, 7, '/image/AnhSanPham/DTNEST Tổ yến chưng không đường/Hộp quà/DSC07809.jpg', 'DTNest - Yến chưng không đường 70ml', false, 6, '2026-12-09 02:58:41.970395+00'),
	(59, 7, '/image/AnhSanPham/DTNEST Tổ yến chưng không đường/Hộp quà/DSC07812.jpg', 'DTNest - Yến chưng không đường 70ml', false, 7, '2026-12-09 02:58:41.970395+00'),
	(60, 7, '/image/AnhSanPham/DTNEST Tổ yến chưng không đường/Hộp quà/DSC07813.jpg', 'DTNest - Yến chưng không đường 70ml', false, 8, '2026-12-09 02:58:41.970395+00'),
	(61, 7, '/image/AnhSanPham/DTNEST Tổ yến chưng không đường/Hộp quà/DSC07815.jpg', 'DTNest - Yến chưng không đường 70ml', false, 9, '2026-12-09 02:58:41.970395+00'),
	(62, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Hũ lẻ/DSC07798.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', true, 1, '2026-12-09 02:58:41.970395+00'),
	(63, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Hũ lẻ/DSC07799.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 2, '2026-12-09 02:58:41.970395+00'),
	(64, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Hũ lẻ/DSC07800.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 3, '2026-12-09 02:58:41.970395+00'),
	(65, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Hũ lẻ/DSC07801.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 4, '2026-12-09 02:58:41.970395+00'),
	(66, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Hũ lẻ/DSC07802.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 5, '2026-12-09 02:58:41.970395+00'),
	(67, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Lốc/DSC08858.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 6, '2026-12-09 02:58:41.970395+00'),
	(68, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Lốc/DSC08859.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 7, '2026-12-09 02:58:41.970395+00'),
	(69, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Lốc/DSC08860.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 8, '2026-12-09 02:58:41.970395+00'),
	(70, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Hộp quà/DSC07793.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 9, '2026-12-09 02:58:41.970395+00'),
	(71, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Hộp quà/DSC07794.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 10, '2026-12-09 02:58:41.970395+00'),
	(72, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Hộp quà/DSC07795.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 11, '2026-12-09 02:58:41.970395+00'),
	(73, 8, '/image/AnhSanPham/DTNEST Tổ yến chưng tứ vị/Hộp quà/DSC07796.jpg', 'DTNest - Yến chưng đường phèn tứ vị 70ml', false, 12, '2026-12-09 02:58:41.970395+00'),
	(74, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Hũ lẻ/DSC08040.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', true, 1, '2026-12-09 02:58:41.970395+00'),
	(75, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Hũ lẻ/DSC08041.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 2, '2026-12-09 02:58:41.970395+00'),
	(76, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Hũ lẻ/DSC08042.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 3, '2026-12-09 02:58:41.970395+00'),
	(77, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Hũ lẻ/DSC08043.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 4, '2026-12-09 02:58:41.970395+00'),
	(78, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Hũ lẻ/DSC08044.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 5, '2026-12-09 02:58:41.970395+00'),
	(79, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Lốc/DSC08861.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 6, '2026-12-09 02:58:41.970395+00'),
	(80, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Lốc/DSC08862.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 7, '2026-12-09 02:58:41.970395+00'),
	(81, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Lốc/DSC08863.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 8, '2026-12-09 02:58:41.970395+00'),
	(82, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Hộp quà/DSC08034.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 9, '2026-12-09 02:58:41.970395+00'),
	(83, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Hộp quà/DSC08035.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 10, '2026-12-09 02:58:41.970395+00'),
	(84, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Hộp quà/DSC08036.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 11, '2026-12-09 02:58:41.970395+00'),
	(85, 9, '/image/AnhSanPham/DTNEST Tổ yến chưng đông trùng hạ thảo/Hộp quà/DSC08037.jpg', 'DTNest - Yến chưng đông trùng hạ thảo 70ml', false, 12, '2026-12-09 02:58:41.970395+00'),
	(86, 10, '/image/AnhSanPham/TPBS DTNEST Yến sữa dành cho trẻ em/Hũ lẻ/DSC08848.jpg', 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', true, 1, '2026-12-09 02:58:41.970395+00'),
	(87, 10, '/image/AnhSanPham/TPBS DTNEST Yến sữa dành cho trẻ em/Hũ lẻ/DSC08849.jpg', 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', false, 2, '2026-12-09 02:58:41.970395+00'),
	(88, 10, '/image/AnhSanPham/TPBS DTNEST Yến sữa dành cho trẻ em/Hũ lẻ/DSC08850.jpg', 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', false, 3, '2026-12-09 02:58:41.970395+00'),
	(89, 10, '/image/AnhSanPham/TPBS DTNEST Yến sữa dành cho trẻ em/Hũ lẻ/DSC08851.jpg', 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', false, 4, '2026-12-09 02:58:41.970395+00'),
	(90, 10, '/image/AnhSanPham/TPBS DTNEST Yến sữa dành cho trẻ em/Hũ lẻ/DSC08854.jpg', 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', false, 5, '2026-12-09 02:58:41.970395+00'),
	(91, 10, '/image/AnhSanPham/TPBS DTNEST Yến sữa dành cho trẻ em/Khay/DSC08864.jpg', 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', false, 6, '2026-12-09 02:58:41.970395+00'),
	(92, 10, '/image/AnhSanPham/TPBS DTNEST Yến sữa dành cho trẻ em/Khay/DSC08866.jpg', 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', false, 7, '2026-12-09 02:58:41.970395+00'),
	(93, 10, '/image/AnhSanPham/TPBS DTNEST Yến sữa dành cho trẻ em/Khay/DSC08869.jpg', 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', false, 8, '2026-12-09 02:58:41.970395+00'),
	(94, 11, '/image/AnhSanPham/DTNEST Yến thố 800g/DSC00043.jpg', 'DTNest - Yến tươi', true, 1, '2026-12-09 02:58:41.970395+00'),
	(95, 11, '/image/AnhSanPham/DTNEST Yến thố 800g/DSC00044.jpg', 'DTNest - Yến tươi', false, 2, '2026-12-09 02:58:41.970395+00'),
	(96, 11, '/image/AnhSanPham/DTNEST Yến thố 800g/DSC00045.jpg', 'DTNest - Yến tươi', false, 3, '2026-12-09 02:58:41.970395+00'),
	(97, 11, '/image/AnhSanPham/DTNEST Yến thố 800g/ytt4.jpg', 'DTNest - Yến tươi', false, 4, '2026-12-09 02:58:41.970395+00'),
	(98, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 100gr/DSC08820.jpg', 'Okinawa - Rong nho tách nước', true, 1, '2026-12-09 02:58:41.970395+00'),
	(99, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 100gr/DSC08821.jpg', 'Okinawa - Rong nho tách nước', false, 2, '2026-12-09 02:58:41.970395+00'),
	(100, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 100gr/DSC08822.jpg', 'Okinawa - Rong nho tách nước', false, 3, '2026-12-09 02:58:41.970395+00');
INSERT INTO public.hinh_anh_san_pham (id, id_san_pham, url_hinh_anh, van_ban_thay_the, la_anh_chinh, thu_tu, ngay_tao) OVERRIDING SYSTEM VALUE VALUES
	(101, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 100gr/DSC08823.jpg', 'Okinawa - Rong nho tách nước', false, 4, '2026-12-09 02:58:41.970395+00'),
	(102, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 100gr/DSC08824.jpg', 'Okinawa - Rong nho tách nước', false, 5, '2026-12-09 02:58:41.970395+00'),
	(103, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 100gr/DSC08825.jpg', 'Okinawa - Rong nho tách nước', false, 6, '2026-12-09 02:58:41.970395+00'),
	(104, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 240gr/DSC08812.jpg', 'Okinawa - Rong nho tách nước', false, 7, '2026-12-09 02:58:41.970395+00'),
	(105, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 240gr/DSC09611.jpg', 'Okinawa - Rong nho tách nước', false, 8, '2026-12-09 02:58:41.970395+00'),
	(106, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 240gr/DSC09612.jpg', 'Okinawa - Rong nho tách nước', false, 9, '2026-12-09 02:58:41.970395+00'),
	(107, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Hộp 240gr/DSC09614.jpg', 'Okinawa - Rong nho tách nước', false, 10, '2026-12-09 02:58:41.970395+00'),
	(108, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Túi zip 100gr/Bản sao của Bản sao của DSC00902.jpg', 'Okinawa - Rong nho tách nước', false, 11, '2026-12-09 02:58:41.970395+00'),
	(109, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Túi zip 100gr/Bản sao của Bản sao của DSC00903.jpg', 'Okinawa - Rong nho tách nước', false, 12, '2026-12-09 02:58:41.970395+00'),
	(110, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Túi zip 100gr/Bản sao của Bản sao của DSC00904.jpg', 'Okinawa - Rong nho tách nước', false, 13, '2026-12-09 02:58:41.970395+00'),
	(111, 12, '/image/AnhSanPham/Rong nho tách nước Okinawa/Túi zip 100gr/Bản sao của Bản sao của DSC00905.jpg', 'Okinawa - Rong nho tách nước', false, 14, '2026-12-09 02:58:41.970395+00'),
	(112, 13, '/image/AnhSanPham/OKINAWA Thạch rong nho 3 vị/DSC01975.jpg', 'Thạch thanh rong nho', true, 1, '2026-12-09 02:58:41.970395+00'),
	(113, 13, '/image/AnhSanPham/OKINAWA Thạch rong nho 3 vị/Bản sao của Bản sao của DSC00894.jpg', 'Thạch thanh rong nho', false, 2, '2026-12-09 02:58:41.970395+00'),
	(114, 13, '/image/AnhSanPham/OKINAWA Thạch rong nho 3 vị/Bản sao của Bản sao của DSC00896.jpg', 'Thạch thanh rong nho', false, 3, '2026-12-09 02:58:41.970395+00'),
	(115, 13, '/image/AnhSanPham/OKINAWA Thạch rong nho 3 vị/Bản sao của Bản sao của DSC00897.jpg', 'Thạch thanh rong nho', false, 4, '2026-12-09 02:58:41.970395+00'),
	(116, 13, '/image/AnhSanPham/OKINAWA Thạch rong nho 3 vị/Bản sao của Bản sao của DSC00899.jpg', 'Thạch thanh rong nho', false, 5, '2026-12-09 02:58:41.970395+00'),
	(117, 13, '/image/AnhSanPham/OKINAWA Thạch rong nho 3 vị/Bản sao của Bản sao của DSC00900.jpg', 'Thạch thanh rong nho', false, 6, '2026-12-09 02:58:41.970395+00'),
	(118, 13, '/image/AnhSanPham/OKINAWA Thạch rong nho 3 vị/Bản sao của Bản sao của DSC00901.jpg', 'Thạch thanh rong nho', false, 7, '2026-12-09 02:58:41.970395+00'),
	(119, 13, '/image/AnhSanPham/OKINAWA Thạch rong nho 3 vị/DSC01706.jpg', 'Thạch thanh rong nho', false, 8, '2026-12-09 02:58:41.970395+00'),
	(120, 13, '/image/AnhSanPham/OKINAWA Thạch rong nho 3 vị/f57d3bea-0e55-4001-9871-76473fd07bc6.jfif', 'Thạch thanh rong nho', false, 9, '2026-12-09 02:58:41.970395+00'),
	(121, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến ngũ vị/DSC07681.jpg', 'Chè yến', true, 1, '2026-12-09 02:58:41.970395+00'),
	(122, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến ngũ vị/DSC07682.jpg', 'Chè yến', false, 2, '2026-12-09 02:58:41.970395+00'),
	(123, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến ngũ vị/DSC07689.jpg', 'Chè yến', false, 3, '2026-12-09 02:58:41.970395+00'),
	(124, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến ngũ vị/DSC07691.jpg', 'Chè yến', false, 4, '2026-12-09 02:58:41.970395+00'),
	(125, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến ngũ vị/DSC07692.jpg', 'Chè yến', false, 5, '2026-12-09 02:58:41.970395+00'),
	(126, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến ngũ vị/DSC07722.jpg', 'Chè yến', false, 6, '2026-12-09 02:58:41.970395+00'),
	(127, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến ngũ vị/DSC07727.jpg', 'Chè yến', false, 7, '2026-12-09 02:58:41.970395+00'),
	(128, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến rong nho/DSC07680.jpg', 'Chè yến', false, 8, '2026-12-09 02:58:41.970395+00'),
	(129, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến rong nho/DSC07686.jpg', 'Chè yến', false, 9, '2026-12-09 02:58:41.970395+00'),
	(130, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến rong nho/DSC07687.jpg', 'Chè yến', false, 10, '2026-12-09 02:58:41.970395+00'),
	(131, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến rong nho/DSC07688.jpg', 'Chè yến', false, 11, '2026-12-09 02:58:41.970395+00'),
	(132, 14, '/image/AnhSanPham/DTNEST - Chè tổ yến/DTNEST Chè tổ yến rong nho/DSC07728.jpg', 'Chè yến', false, 12, '2026-12-09 02:58:41.970395+00'),
	(133, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến cao cấp (4 chén)/DSC07702.jpg', 'Hộp chè yến cao cấp', true, 1, '2026-12-09 02:58:41.970395+00'),
	(134, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến cao cấp (4 chén)/DSC07713.jpg', 'Hộp chè yến cao cấp', false, 2, '2026-12-09 02:58:41.970395+00'),
	(135, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến cao cấp (4 chén)/DSC07717.jpg', 'Hộp chè yến cao cấp', false, 3, '2026-12-09 02:58:41.970395+00'),
	(136, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến cao cấp (4 chén)/DSC07720.jpg', 'Hộp chè yến cao cấp', false, 4, '2026-12-09 02:58:41.970395+00'),
	(137, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến (2 chén)/DSC07965.jpg', 'Hộp chè yến cao cấp', false, 5, '2026-12-09 02:58:41.970395+00'),
	(138, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến (2 chén)/DSC07971.jpg', 'Hộp chè yến cao cấp', false, 6, '2026-12-09 02:58:41.970395+00'),
	(139, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến (2 chén)/DSC07974.jpg', 'Hộp chè yến cao cấp', false, 7, '2026-12-09 02:58:41.970395+00'),
	(140, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến (2 chén)/DSC07979.jpg', 'Hộp chè yến cao cấp', false, 8, '2026-12-09 02:58:41.970395+00'),
	(141, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến (2 chén)/DSC07980.jpg', 'Hộp chè yến cao cấp', false, 9, '2026-12-09 02:58:41.970395+00'),
	(142, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến premium (4 chén)/z6993961503487_9376954104e711d33d21afc12f061e80.jpg', 'Hộp chè yến cao cấp', false, 10, '2026-12-09 02:58:41.970395+00'),
	(143, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến premium (4 chén)/z6993963776973_e2d8ff915cf51c855f76cab67e38a040.jpg', 'Hộp chè yến cao cấp', false, 11, '2026-12-09 02:58:41.970395+00'),
	(144, 15, '/image/AnhSanPham/DTNEST - Chè tổ yến/Hộp quà chè yến premium (4 chén)/z6993966973814_492f4ab00e9a41d28656f995b288de3f.jpg', 'Hộp chè yến cao cấp', false, 12, '2026-12-09 02:58:41.970395+00'),
	(145, 16, '/image/AnhSanPham/OKINAWA Thạch mềm rong nho 4 vị/Bản sao của Bản sao của DSC00069.jpg', 'Thạch mềm rong nho 4 vị', true, 1, '2026-12-09 02:58:41.970395+00'),
	(146, 16, '/image/AnhSanPham/OKINAWA Thạch mềm rong nho 4 vị/Bản sao của Bản sao của DSC00070.jpg', 'Thạch mềm rong nho 4 vị', false, 2, '2026-12-09 02:58:41.970395+00'),
	(147, 16, '/image/AnhSanPham/OKINAWA Thạch mềm rong nho 4 vị/Bản sao của Bản sao của DSC01985.jpg', 'Thạch mềm rong nho 4 vị', false, 3, '2026-12-09 02:58:41.970395+00'),
	(148, 16, '/image/AnhSanPham/OKINAWA Thạch mềm rong nho 4 vị/Bản sao của Bản sao của DSC01990.jpg', 'Thạch mềm rong nho 4 vị', false, 4, '2026-12-09 02:58:41.970395+00'),
	(149, 16, '/image/AnhSanPham/OKINAWA Thạch mềm rong nho 4 vị/Bản sao của Bản sao của DSC01995.jpg', 'Thạch mềm rong nho 4 vị', false, 5, '2026-12-09 02:58:41.970395+00');


--
-- Data for Name: hoa_don; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: job_batches; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Data for Name: jobs; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Data for Name: khach_hang; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: khuyen_mai; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.khuyen_mai (id, ma, ten, mo_ta, loai_giam_gia, gia_tri_giam, gia_tri_don_toi_thieu, muc_giam_toi_da, gioi_han_su_dung, so_lan_da_dung, ngay_bat_dau, ngay_ket_thuc, dang_hoat_dong, ngay_tao, ngay_cap_nhat, pham_vi_ap_dung) OVERRIDING SYSTEM VALUE VALUES
	(1, 'QUATANG40', 'Quà cuối năm', 'Giảm 40.000đ cho đơn từ 500.000đ, chưa tính phí giao hàng.', 'FIXED_AMOUNT', 40000, 500000, NULL, 150, 5, '2026-12-11 00:00:00+07', '2026-12-31 23:59:00+07', true, '2026-12-10 17:54:00+07', '2026-12-20 18:46:00+07', 'ORDER'),
	(2, 'THANG12', 'Ưu đãi giữa tháng 12', 'Giảm 20.000đ cho đơn từ 250.000đ, chưa tính phí giao hàng.', 'FIXED_AMOUNT', 20000, 250000, NULL, 80, 3, '2026-12-15 00:00:00+07', '2026-12-18 23:59:00+07', false, '2026-12-10 17:54:00+07', '2026-12-17 19:37:00+07', 'ORDER');


--
-- Data for Name: lich_su_trang_thai_don_hang; Type: TABLE DATA; Schema: public; Owner: -
--





--
-- Data for Name: lo_hang; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.lo_hang (id, id_bien_the, ma_lo, ngay_san_xuat, han_su_dung, so_luong_ban_dau, so_luong_con_lai, gia_von, ngay_nhap, ngay_tao, ngay_cap_nhat) OVERRIDING SYSTEM VALUE VALUES
	(1, 1, 'NK261211-001', NULL, '2027-03-10', 27, 24, NULL, '2026-12-11 07:03:00+07', '2026-12-11 07:03:00+07', '2026-12-15 17:37:00+07'),
	(2, 2, 'NK261211-002', NULL, '2027-03-10', 27, 24, NULL, '2026-12-11 07:04:00+07', '2026-12-11 07:04:00+07', '2026-12-16 10:28:00+07'),
	(3, 3, 'NK261211-003', NULL, '2027-03-10', 28, 26, NULL, '2026-12-11 07:05:00+07', '2026-12-11 07:05:00+07', '2026-12-14 12:39:00+07'),
	(4, 4, 'NK261211-004', NULL, '2027-03-10', 26, 26, NULL, '2026-12-11 07:06:00+07', '2026-12-11 07:06:00+07', '2026-12-11 07:06:00+07'),
	(5, 5, 'NK261211-005', NULL, '2027-03-10', 26, 25, NULL, '2026-12-11 07:07:00+07', '2026-12-11 07:07:00+07', '2026-12-12 08:43:00+07'),
	(6, 6, 'NK261211-006', NULL, '2027-03-10', 32, 30, NULL, '2026-12-11 07:08:00+07', '2026-12-11 07:08:00+07', '2026-12-12 08:43:00+07'),
	(7, 7, 'NK261211-007', NULL, '2027-03-10', 32, 31, NULL, '2026-12-11 07:09:00+07', '2026-12-11 07:09:00+07', '2026-12-16 10:28:00+07'),
	(8, 8, 'NK261211-008', NULL, '2027-03-10', 28, 26, NULL, '2026-12-11 07:28:00+07', '2026-12-11 07:28:00+07', '2026-12-11 14:27:00+07'),
	(9, 9, 'NK261211-009', NULL, '2027-03-10', 34, 33, NULL, '2026-12-11 07:29:00+07', '2026-12-11 07:29:00+07', '2026-12-15 17:37:00+07'),
	(10, 10, 'NK261211-010', NULL, '2027-03-10', 35, 34, NULL, '2026-12-11 07:30:00+07', '2026-12-11 07:30:00+07', '2026-12-21 10:19:00+07'),
	(11, 11, 'NK261211-011', NULL, '2027-03-10', 32, 29, NULL, '2026-12-11 07:31:00+07', '2026-12-11 07:31:00+07', '2026-12-20 18:46:00+07'),
	(12, 12, 'NK261211-012', NULL, '2027-03-10', 36, 36, NULL, '2026-12-11 07:32:00+07', '2026-12-11 07:32:00+07', '2026-12-11 07:32:00+07'),
	(13, 13, 'NK261211-013', NULL, '2027-03-10', 37, 37, NULL, '2026-12-11 07:33:00+07', '2026-12-11 07:33:00+07', '2026-12-11 07:33:00+07'),
	(14, 14, 'NK261211-014', NULL, '2027-03-10', 39, 38, NULL, '2026-12-11 07:34:00+07', '2026-12-11 07:34:00+07', '2026-12-17 19:37:00+07'),
	(15, 15, 'NK261211-015', NULL, '2027-03-10', 39, 39, NULL, '2026-12-11 07:35:00+07', '2026-12-11 07:35:00+07', '2026-12-11 07:35:00+07'),
	(16, 16, 'NK261211-016', NULL, '2027-03-10', 45, 40, NULL, '2026-12-11 07:54:00+07', '2026-12-11 07:54:00+07', '2026-12-21 10:19:00+07'),
	(17, 17, 'NK261211-017', NULL, '2027-03-10', 44, 41, NULL, '2026-12-11 07:55:00+07', '2026-12-11 07:55:00+07', '2026-12-19 16:04:00+07'),
	(18, 18, 'NK261211-018', NULL, '2027-03-10', 42, 42, NULL, '2026-12-11 07:56:00+07', '2026-12-11 07:56:00+07', '2026-12-11 07:56:00+07'),
	(19, 19, 'NK261211-019', NULL, '2027-03-10', 44, 43, NULL, '2026-12-11 07:57:00+07', '2026-12-11 07:57:00+07', '2026-12-14 08:10:00+07'),
	(20, 20, 'NK261211-020', NULL, '2027-03-10', 44, 44, NULL, '2026-12-11 07:58:00+07', '2026-12-11 07:58:00+07', '2026-12-11 07:58:00+07'),
	(21, 21, 'NK261211-021', NULL, '2027-03-10', 47, 45, NULL, '2026-12-11 07:59:00+07', '2026-12-11 07:59:00+07', '2026-12-14 08:10:00+07'),
	(22, 22, 'NK261211-022', NULL, '2027-03-10', 46, 46, NULL, '2026-12-11 08:00:00+07', '2026-12-11 08:00:00+07', '2026-12-11 08:00:00+07'),
	(23, 23, 'NK261211-023', NULL, '2027-03-10', 48, 47, NULL, '2026-12-11 08:01:00+07', '2026-12-11 08:01:00+07', '2026-12-19 16:04:00+07'),
	(24, 24, 'NK261211-024', NULL, '2027-03-10', 48, 48, NULL, '2026-12-11 08:20:00+07', '2026-12-11 08:20:00+07', '2026-12-11 08:20:00+07'),
	(25, 25, 'NK261211-025', NULL, '2027-03-10', 50, 49, NULL, '2026-12-11 08:21:00+07', '2026-12-11 08:21:00+07', '2026-12-13 15:52:00+07'),
	(26, 26, 'NK261211-026', NULL, '2027-03-10', 49, 49, NULL, '2026-12-11 08:22:00+07', '2026-12-11 08:22:00+07', '2026-12-11 08:22:00+07'),
	(27, 27, 'NK261211-027', NULL, '2027-03-10', 52, 51, NULL, '2026-12-11 08:23:00+07', '2026-12-11 08:23:00+07', '2026-12-13 09:26:00+07'),
	(28, 28, 'NK261211-028', NULL, '2027-03-10', 55, 52, NULL, '2026-12-11 08:24:00+07', '2026-12-11 08:24:00+07', '2026-12-21 08:12:00+07'),
	(29, 29, 'NK261211-029', NULL, '2027-03-10', 56, 53, NULL, '2026-12-11 08:25:00+07', '2026-12-11 08:25:00+07', '2026-12-15 09:45:00+07'),
	(30, 30, 'NK261211-030', NULL, '2027-03-10', 57, 54, NULL, '2026-12-11 08:26:00+07', '2026-12-11 08:26:00+07', '2026-12-12 16:47:00+07'),
	(31, 31, 'NK261211-031', NULL, '2027-03-10', 56, 55, NULL, '2026-12-11 08:27:00+07', '2026-12-11 08:27:00+07', '2026-12-21 08:12:00+07'),
	(32, 32, 'NK261211-032', NULL, '2027-03-10', 56, 56, NULL, '2026-12-11 08:46:00+07', '2026-12-11 08:46:00+07', '2026-12-11 08:46:00+07'),
	(33, 33, 'NK261211-033', NULL, '2027-03-10', 57, 56, NULL, '2026-12-11 08:47:00+07', '2026-12-11 08:47:00+07', '2026-12-13 11:05:00+07'),
	(34, 34, 'NK261211-034', NULL, '2027-03-10', 58, 57, NULL, '2026-12-11 08:48:00+07', '2026-12-11 08:48:00+07', '2026-12-13 11:05:00+07'),
	(35, 35, 'NK261211-035', NULL, '2027-03-10', 59, 59, NULL, '2026-12-11 08:49:00+07', '2026-12-11 08:49:00+07', '2026-12-18 13:28:00+07'),
	(36, 36, 'NK261211-036', NULL, '2027-03-10', 61, 60, NULL, '2026-12-11 08:50:00+07', '2026-12-11 08:50:00+07', '2026-12-18 08:55:00+07'),
	(37, 37, 'NK261211-037', NULL, '2027-03-10', 61, 61, NULL, '2026-12-11 08:51:00+07', '2026-12-11 08:51:00+07', '2026-12-12 12:54:00+07'),
	(38, 38, 'NK261211-038', NULL, '2027-03-10', 63, 62, NULL, '2026-12-11 08:52:00+07', '2026-12-11 08:52:00+07', '2026-12-13 09:26:00+07'),
	(39, 39, 'NK261211-039', NULL, '2027-03-10', 64, 63, NULL, '2026-12-11 08:53:00+07', '2026-12-11 08:53:00+07', '2026-12-14 20:16:00+07'),
	(40, 40, 'NK261211-040', NULL, '2027-03-10', 64, 64, NULL, '2026-12-11 09:12:00+07', '2026-12-11 09:12:00+07', '2026-12-11 09:12:00+07'),
	(41, 41, 'NK261211-041', NULL, '2027-03-10', 66, 65, NULL, '2026-12-11 09:13:00+07', '2026-12-11 09:13:00+07', '2026-12-14 20:16:00+07'),
	(42, 42, 'NK261211-042', NULL, '2027-03-10', 66, 66, NULL, '2026-12-11 09:14:00+07', '2026-12-11 09:14:00+07', '2026-12-11 09:14:00+07'),
	(43, 43, 'NK261211-043', NULL, '2027-03-10', 67, 67, NULL, '2026-12-11 09:15:00+07', '2026-12-11 09:15:00+07', '2026-12-11 09:15:00+07'),
	(47, 47, 'NK261217-047', NULL, '2026-12-24', 86, 86, '500', '2026-12-17 21:05:00+07', '2026-12-17 21:05:00+07', '2026-12-17 21:05:00+07');


--
-- Data for Name: migrations; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.migrations (id, migration, batch) VALUES
	(1, '0001_01_01_000000_create_users_table', 1),
	(2, '0001_01_01_000001_create_cache_table', 1),
	(3, '0001_01_01_000002_create_jobs_table', 1),
	(4, '2026_12_08_024451_create_personal_access_tokens_table', 2),
	(5, '2026_12_08_024840_create_products_table', 3),
	(7, '0000_00_00_000000_du_lieu_mau', 0),
	(8, '2026_12_17_130000_create_payments', 4),
	(9, '2026_12_17_150000_add_shipping_vouchers', 5);


--
-- Data for Name: password_reset_tokens; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Data for Name: personal_access_tokens; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: quan_tri_vien; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: san_pham; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.san_pham (id, id_danh_muc, ten, duong_dan, mo_ta_ngan, mo_ta, thuong_hieu, noi_bat, dang_hoat_dong, ngay_tao, ngay_cap_nhat, thanh_phan, huong_dan_su_dung) OVERRIDING SYSTEM VALUE VALUES
	(1, 1, 'KhaNest - Yến chưng đường phèn 70ml', 'khanest-yen-chung-duong-phen', 'Yến chưng đường phèn KhaNest, hũ 70 ml.', 'KhaNest yến chưng đường phèn là dòng yến chưng vị ngọt, đóng hũ 70 ml. Hũ lẻ phù hợp khi muốn dùng thử hoặc mua từng phần. Lốc 6 hũ thuận tiện khi mua dùng chung trong gia đình, còn hộp quà 6 hũ là lựa chọn để biếu tặng. Cả ba quy cách đều thuộc cùng dòng yến chưng đường phèn, khác nhau ở cách đóng gói và số hũ.', 'KhaNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Thành phần được nêu trong tên sản phẩm gồm tổ yến và đường phèn. Xem nhãn để biết thành phần đầy đủ và hàm lượng.', 'Kiểm tra niêm phong và hạn dùng trước khi mở hũ. Xem hướng dẫn dùng và bảo quản trên nhãn của quy cách đã chọn.'),
	(2, 1, 'KhaNest - Yến chưng dành cho trẻ em Taurine + Lysine', 'khanest-yen-tre-em-taurine-lysine', 'Yến chưng KhaNest dòng trẻ em Taurine + Lysine.', 'Yến chưng Taurine + Lysine thuộc dòng KhaNest dành cho trẻ em. Tên phiên bản trên nhãn giúp phân biệt với dòng KhaNest Canxi khi đặt hàng. Sản phẩm có hũ bán lẻ để mua từng phần và lốc 6 hũ để mua nhiều phần cùng lúc. Khi chọn cho trẻ, kiểm tra độ tuổi sử dụng, khẩu phần và thành phần trên nhãn của đúng phiên bản.', 'KhaNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tổ yến, taurine và lysine là các thành phần được nêu trong tên sản phẩm. Xem nhãn để biết danh sách đầy đủ và hàm lượng.', 'Đọc hướng dẫn trên nhãn về độ tuổi, khẩu phần và bảo quản. Người lớn kiểm tra nhãn và tình trạng hũ trước khi cho trẻ dùng.'),
	(3, 1, 'KhaNest - Yến chưng dành cho trẻ em Canxi', 'khanest-yen-tre-em-canxi', 'Yến chưng KhaNest dòng trẻ em Canxi, có hũ lẻ và lốc 6 hũ.', 'Yến chưng KhaNest phiên bản Canxi là một lựa chọn trong dòng sản phẩm dành cho trẻ em. Chữ Canxi trên bao bì dùng để nhận biết phiên bản này khi chọn giữa các dòng KhaNest. Danh mục có hũ bán lẻ và lốc 6 hũ. Hũ lẻ tiện khi muốn xem bao bì và dùng thử, còn lốc phù hợp khi đã chọn được phiên bản cần mua.', 'KhaNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tổ yến và canxi là các thành phần được nêu trong tên sản phẩm. Dạng canxi, hàm lượng và danh sách đầy đủ xem trên nhãn.', 'Kiểm tra độ tuổi sử dụng, khẩu phần và những lưu ý trên nhãn. Người lớn mở hũ và chuẩn bị phần dùng theo hướng dẫn trên bao bì.'),
	(4, 1, 'DTNest - Yến chưng đường phèn 70ml', 'dtnest-yen-chung-duong-phen', 'Yến chưng đường phèn DTNest, hũ 70 ml.', 'DTNest yến chưng đường phèn được đóng hũ 70 ml và bán theo ba quy cách. Hũ lẻ là lựa chọn khi chỉ muốn lấy từng phần. Lốc 6 hũ và khay màng co 6 hũ có cùng số hũ nhưng kiểu đóng gói khác nhau. Khi đặt mua để chia phần hoặc dùng chung, có thể xem ảnh của biến thể để chọn kiểu đóng gói phù hợp.', 'DTNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Thành phần được nêu trong tên sản phẩm gồm tổ yến và đường phèn. Xem nhãn hũ để biết công thức đầy đủ.', 'Kiểm tra hạn dùng và nắp hũ trước khi mở. Dùng và bảo quản theo nhãn trên hũ, kể cả khi mua theo lốc hoặc khay.'),
	(5, 1, 'DTNest - Hộp quà yến chưng đường phèn', 'dtnest-hop-qua-yen-duong-phen', 'Hộp quà DTNest gồm 6 hũ yến chưng đường phèn.', 'Đây là quy cách hộp quà của dòng yến chưng đường phèn DTNest. Mỗi hộp gồm 6 hũ để có thể gửi biếu theo nguyên hộp hoặc mở ra chia thành từng phần. Kiểu hộp quà phân biệt sản phẩm này với hũ lẻ, lốc và khay màng co trong cùng dòng. Người mua có thể xem ảnh quy cách để nhận biết hộp khi chọn quà.', 'DTNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tổ yến và đường phèn là các thành phần được nêu cho dòng yến chưng này. Xem nhãn trên từng hũ để biết thành phần đầy đủ.', 'Mở hộp và kiểm tra niêm phong, hạn dùng của từng hũ. Làm theo hướng dẫn trên nhãn hũ khi dùng hoặc bảo quản các hũ còn lại.'),
	(6, 1, 'DTNest - Yến chưng dành cho trẻ em 70ml', 'dtnest-yen-tre-em', 'Yến chưng DTNest dòng trẻ em, hũ 70 ml.', 'DTNest yến chưng dòng trẻ em được bán theo hũ 70 ml. Ngoài hũ lẻ còn có lốc 6 hũ, khay màng co 6 hũ và hộp quà 6 hũ. Các quy cách nhiều hũ khác nhau ở kiểu bao bì, vì vậy nên chọn đúng biến thể khi muốn mua để dùng trong gia đình hoặc biếu tặng. Thông tin dành cho trẻ nằm trên nhãn của từng hũ.', 'DTNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tổ yến được nêu trong tên sản phẩm. Xem nhãn để biết đầy đủ các thành phần, hàm lượng và lưu ý dị ứng nếu có.', 'Người lớn xem độ tuổi khuyến nghị, khẩu phần và hướng dẫn bảo quản trên nhãn trước khi cho trẻ dùng.'),
	(7, 1, 'DTNest - Yến chưng không đường 70ml', 'dtnest-yen-khong-duong', 'Yến chưng không đường DTNest, hũ 70 ml hoặc hộp quà 6 hũ.', 'DTNest yến chưng không đường là phiên bản được ghi riêng trong danh mục DTNest. Sản phẩm có hũ lẻ 70 ml để chọn từng phần và hộp quà 6 hũ để biếu hoặc dùng chung. Khi đặt hàng, đối chiếu tên biến thể và nhãn trên bao bì để chọn đúng phiên bản. Bảng thành phần và thông tin dinh dưỡng trên nhãn cung cấp chi tiết về công thức.', 'DTNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tổ yến được nêu trong tên sản phẩm, phiên bản ghi là không đường. Xem nhãn để biết thành phần và thông tin dinh dưỡng đầy đủ.', 'Kiểm tra niêm phong và hạn dùng của hũ. Làm theo hướng dẫn dùng và bảo quản trên nhãn sản phẩm.'),
	(8, 1, 'DTNest - Yến chưng đường phèn tứ vị 70ml', 'dtnest-yen-tu-vi', 'Yến chưng đường phèn tứ vị DTNest, hũ 70 ml.', 'Yến chưng đường phèn tứ vị là một phiên bản của dòng yến chưng DTNest, đóng hũ 70 ml. Người mua có thể chọn hũ lẻ, lốc 6 hũ hoặc hộp quà 6 hũ. Hũ lẻ phù hợp khi muốn thử phiên bản tứ vị trước, còn các quy cách 6 hũ tiện khi mua để chia phần. Đối chiếu chữ tứ vị trên bao bì khi chọn giữa các dòng yến chưng của DTNest.', 'DTNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tên sản phẩm nêu tổ yến và đường phèn, với tên phiên bản là tứ vị. Xem nhãn để biết đầy đủ nguyên liệu của phiên bản.', 'Đọc hướng dẫn trên hũ, kiểm tra hạn dùng và niêm phong trước khi mở. Bảo quản theo thông tin ghi trên bao bì.'),
	(9, 1, 'DTNest - Yến chưng đông trùng hạ thảo 70ml', 'dtnest-yen-dong-trung-ha-thao', 'Yến chưng đông trùng hạ thảo DTNest, hũ 70 ml.', 'DTNest yến chưng đông trùng hạ thảo thuộc dòng yến chưng đóng hũ 70 ml. Bao bì của phiên bản này mang tên đông trùng hạ thảo để phân biệt với dòng đường phèn, tứ vị và không đường. Có thể chọn hũ lẻ để mua từng phần, lốc 6 hũ để dùng chung hoặc hộp quà 6 hũ khi cần một quy cách biếu tặng.', 'DTNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tổ yến và đông trùng hạ thảo là các thành phần được nêu trong tên sản phẩm. Xem nhãn để biết hàm lượng và công thức đầy đủ.', 'Kiểm tra hạn dùng và đọc hướng dẫn trên nhãn hũ. Dùng và bảo quản theo thông tin của nhà sản xuất trên bao bì.'),
	(10, 2, 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', 'dtnest-sua-yen-tre-em', 'Thực phẩm bổ sung sữa yến DTNest dòng trẻ em, hũ 70 ml.', 'Sữa yến DTNest dành cho trẻ em được giới thiệu trong danh mục là thực phẩm bổ sung và đóng hũ 70 ml. Quầy hàng có hũ lẻ và khay màng co 4 hũ, giúp người mua chọn số lượng theo nhu cầu. Khi chọn sản phẩm cho trẻ, hãy xem bảng thành phần, thông tin dị ứng và hướng dẫn sử dụng trên nhãn của đúng quy cách.', 'DTNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tên sản phẩm ghi sữa yến. Xem nhãn để xác định nguyên liệu cụ thể, hàm lượng và thông tin dị ứng.', 'Kiểm tra độ tuổi sử dụng, khẩu phần và lưu ý dị ứng trên nhãn. Người lớn kiểm tra hạn dùng, mở hũ và làm theo hướng dẫn sử dụng trên bao bì.'),
	(11, 3, 'DTNest - Yến tươi', 'dtnest-yen-tuoi', 'Yến tươi DTNest, quy cách thố 800 g.', 'DTNest yến tươi được bán theo thố 800 g. Đây là quy cách tính theo khối lượng, phù hợp khi cần chọn lượng nguyên liệu để chuẩn bị nhiều phần. Khi đặt hàng, đối chiếu tên yến tươi và quy cách thố 800 g. Xem nhãn để xác định cách chế biến và điều kiện bảo quản của sản phẩm trước khi lên kế hoạch sử dụng.', 'DTNest', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Yến tươi được nêu trong tên sản phẩm. Xem nhãn thố để biết thành phần đầy đủ.', 'Đọc nhãn thố để xác định các bước chuẩn bị hoặc chế biến trước khi dùng. Tuân theo nhiệt độ, thời gian bảo quản và hạn dùng ghi trên bao bì.'),
	(12, 4, 'Okinawa - Rong nho tách nước', 'okinawa-rong-nho-tach-nuoc', 'Rong nho tách nước Okinawa, có hộp và túi zip.', 'Rong nho tách nước Okinawa có ba quy cách để chọn theo lượng cần chuẩn bị. Hộp 100 g gồm 5 gói và hộp 240 g gồm 12 gói, thuận tiện khi muốn mở từng phần. Túi zip 100 g là lựa chọn đóng túi. Sau khi chuẩn bị đúng hướng dẫn của quy cách đã chọn, rong nho có thể dùng kèm salad, món cuốn hoặc các món ăn khác.', 'Okinawa', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Rong nho là nguyên liệu được nêu trong tên sản phẩm. Xem nhãn của hộp hoặc túi để biết đầy đủ thành phần và thông tin gói đi kèm, nếu có.', 'Chuẩn bị rong nho theo các bước và thời gian ghi trên bao bì trước khi dùng. Với hộp chia gói, chỉ mở số gói cần dùng và bảo quản phần còn lại theo nhãn.'),
	(13, 5, 'Thạch thanh rong nho', 'thach-thanh-rong-nho', 'Thạch rong nho dạng thanh, có hộp 15 cây và gói theo khối lượng.', 'Thạch rong nho dạng thanh được bán theo hộp 15 cây hoặc theo khối lượng 500 g và 1.000 g. Hộp tính theo cây tiện khi muốn chia số phần trước khi mua. Hai quy cách theo khối lượng phù hợp khi chọn lượng thạch để dùng chung. Kiểm tra tên biến thể khi đặt hàng để phân biệt hộp 15 cây với các lựa chọn theo gam.', NULL, false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Rong nho được nêu trong tên sản phẩm. Xem nhãn của quy cách đã chọn để biết thành phần và hương vị cụ thể.', 'Kiểm tra hạn dùng, mở phần cần dùng và sử dụng theo nhãn. Với trẻ nhỏ, làm theo cảnh báo và hướng dẫn độ tuổi ghi trên bao bì.'),
	(14, 6, 'Chè yến', 'che-yen-chen', 'Chè yến đóng chén, có phiên bản ngũ vị và rong nho.', 'Chè yến được bán theo từng chén với hai lựa chọn là ngũ vị và rong nho. Mua chén lẻ phù hợp khi muốn thử riêng từng vị hoặc phối số lượng khác nhau cho mỗi người. Tên phiên bản được ghi trong lựa chọn quy cách, giúp phân biệt chén ngũ vị và chén rong nho khi đặt hàng. Thành phần của mỗi vị cần đối chiếu trên nhãn chén tương ứng.', NULL, false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tên dòng sản phẩm nêu tổ yến. Rong nho được nêu ở phiên bản chén rong nho. Xem nhãn từng chén để biết công thức của hai phiên bản.', 'Kiểm tra nhãn, hạn dùng và niêm phong trước khi mở chén. Dùng và bảo quản theo hướng dẫn riêng của vị đã chọn.'),
	(15, 6, 'Hộp chè yến cao cấp', 'hop-che-yen-cao-cap', 'Hộp chè yến kết hợp chén rong nho và chén ngũ vị.', 'Hộp chè yến phối hai phiên bản rong nho và ngũ vị trong cùng một hộp. Hộp 2 chén có một chén mỗi loại. Hai quy cách Cao cấp và Premium đều gồm 4 chén, chia đều thành hai chén rong nho và hai chén ngũ vị. Có thể chọn theo số phần cần chia và xem ảnh của từng hộp để nhận biết kiểu đóng gói khi mua biếu.', NULL, false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Hộp gồm chè yến phiên bản rong nho và ngũ vị. Xem nhãn của từng chén để biết đầy đủ thành phần của từng loại.', 'Đối chiếu vị trên nhãn từng chén trước khi chia phần. Kiểm tra niêm phong và hạn dùng, sau đó làm theo hướng dẫn trên chén.'),
	(16, 5, 'Thạch mềm rong nho 4 vị', 'thach-mem-rong-nho-4-vi', 'Thạch mềm rong nho, hộp phối 4 vị.', 'Thạch mềm rong nho được phối bốn vị trong một hộp. Quy cách này phù hợp khi muốn thử nhiều vị trong cùng lần mua hoặc chia cho nhiều người. Chữ 4 vị trên tên biến thể giúp nhận biết sản phẩm với thạch rong nho bán theo thanh hoặc theo khối lượng. Tên từng vị và thông tin thành phần xem trên nhãn của hộp.', NULL, false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Rong nho được nêu trong tên sản phẩm. Xem nhãn hộp để biết các hương vị, thành phần từng vị và thông tin dị ứng nếu có.', 'Kiểm tra hạn dùng và lấy phần cần dùng theo hướng dẫn trên nhãn. Tuân theo lưu ý độ tuổi và cảnh báo khi cho trẻ nhỏ dùng.'),
	(17, 7, 'Baby Joy - Nước trái cây yến sào rong nho', 'baby-joy-nuoc-trai-cay-yen-sao-rong-nho', 'Nước trái cây yến sào rong nho Baby Joy, có 5 vị.', 'Baby Joy là dòng nước trái cây yến sào rong nho có năm lựa chọn bán theo hộp gồm dâu, dưa lưới, xoài, vải và việt quất. Mỗi lựa chọn trong danh mục tương ứng với một vị, thuận tiện khi muốn đặt nhiều hộp cùng vị hoặc phối nhiều vị giữa các hộp. Khi nhận hàng, đối chiếu tên vị trên nhãn với lựa chọn đã đặt.', 'Baby Joy', false, true, '2026-12-09 01:50:45.276067+00', '2026-12-11 01:33:08.559558+00', 'Tên sản phẩm nêu nước trái cây, yến sào và rong nho. Xem nhãn của đúng vị để biết nguyên liệu, hàm lượng và thành phần đầy đủ.', 'Kiểm tra vị, hạn dùng và tình trạng bao bì trước khi mở. Dùng và bảo quản theo hướng dẫn trên hộp của vị đã chọn.'),
	(20, 8, 'Test 1', 'test-sp', 'San pham test', 'San pham test', 'Test', false, false, '2026-12-11 15:53:45.334418+00', '2026-12-11 08:57:40+00', 'San pham test', 'San pham test'),
	(21, 1, 'Test Payment', 'test-payment', 'Test', NULL, 'KhaNest', false, true, '2026-12-17 13:57:14.81133+00', '2026-12-17 13:57:14.81133+00', NULL, NULL);


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Data for Name: thanh_toan; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--




--
-- Name: bien_the_san_pham_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.bien_the_san_pham_id_seq', 47, true);


--
-- Name: chi_tiet_don_hang_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.chi_tiet_don_hang_id_seq', 37, true);


--
-- Name: chi_tiet_gio_hang_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.chi_tiet_gio_hang_id_seq', 14, true);


--
-- Name: chi_tiet_hoa_don_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.chi_tiet_hoa_don_id_seq', 12, true);


--
-- Name: danh_gia_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.danh_gia_id_seq', 15, true);


--
-- Name: danh_muc_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.danh_muc_id_seq', 12, true);


--
-- Name: dia_chi_khach_hang_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.dia_chi_khach_hang_id_seq', 21, true);


--
-- Name: don_hang_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.don_hang_id_seq', 24, true);


--
-- Name: failed_jobs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.failed_jobs_id_seq', 1, false);


--
-- Name: giao_dich_kho_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.giao_dich_kho_id_seq', 83, true);


--
-- Name: giao_dich_thanh_toan_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.giao_dich_thanh_toan_id_seq', 2, true);


--
-- Name: gio_hang_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gio_hang_id_seq', 10, true);


--
-- Name: hinh_anh_san_pham_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.hinh_anh_san_pham_id_seq', 153, true);


--
-- Name: hoa_don_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.hoa_don_id_seq', 8, true);


--
-- Name: jobs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.jobs_id_seq', 1, false);


--
-- Name: khach_hang_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.khach_hang_id_seq', 18, true);


--
-- Name: khuyen_mai_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.khuyen_mai_id_seq', 2, true);


--
-- Name: lich_su_trang_thai_don_hang_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.lich_su_trang_thai_don_hang_id_seq', 106, true);


--
-- Name: lo_hang_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.lo_hang_id_seq', 47, true);


--
-- Name: migrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.migrations_id_seq', 9, true);


--
-- Name: personal_access_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.personal_access_tokens_id_seq', 1, false);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.products_id_seq', 2, true);


--
-- Name: quan_tri_vien_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.quan_tri_vien_id_seq', 5, true);


--
-- Name: san_pham_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.san_pham_id_seq', 21, true);


--
-- Name: thanh_toan_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.thanh_toan_id_seq', 2, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 1, false);


--
-- Name: bien_the_san_pham bien_the_san_pham_ma_sku_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bien_the_san_pham
    ADD CONSTRAINT bien_the_san_pham_ma_sku_key UNIQUE (ma_sku);


--
-- Name: bien_the_san_pham bien_the_san_pham_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bien_the_san_pham
    ADD CONSTRAINT bien_the_san_pham_pkey PRIMARY KEY (id);


--
-- Name: cache_locks cache_locks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cache_locks
    ADD CONSTRAINT cache_locks_pkey PRIMARY KEY (key);


--
-- Name: cache cache_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cache
    ADD CONSTRAINT cache_pkey PRIMARY KEY (key);


--
-- Name: chi_tiet_don_hang chi_tiet_don_hang_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_don_hang
    ADD CONSTRAINT chi_tiet_don_hang_pkey PRIMARY KEY (id);


--
-- Name: chi_tiet_gio_hang chi_tiet_gio_hang_id_gio_hang_id_bien_the_don_vi_tinh_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_gio_hang
    ADD CONSTRAINT chi_tiet_gio_hang_id_gio_hang_id_bien_the_don_vi_tinh_key UNIQUE (id_gio_hang, id_bien_the, don_vi_tinh);


--
-- Name: chi_tiet_gio_hang chi_tiet_gio_hang_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_gio_hang
    ADD CONSTRAINT chi_tiet_gio_hang_pkey PRIMARY KEY (id);


--
-- Name: chi_tiet_hoa_don chi_tiet_hoa_don_id_chi_tiet_don_hang_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_hoa_don
    ADD CONSTRAINT chi_tiet_hoa_don_id_chi_tiet_don_hang_key UNIQUE (id_chi_tiet_don_hang);


--
-- Name: chi_tiet_hoa_don chi_tiet_hoa_don_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_hoa_don
    ADD CONSTRAINT chi_tiet_hoa_don_pkey PRIMARY KEY (id);


--
-- Name: danh_gia danh_gia_id_khach_hang_id_san_pham_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.danh_gia
    ADD CONSTRAINT danh_gia_id_khach_hang_id_san_pham_key UNIQUE (id_khach_hang, id_san_pham);


--
-- Name: danh_gia danh_gia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.danh_gia
    ADD CONSTRAINT danh_gia_pkey PRIMARY KEY (id);


--
-- Name: danh_muc danh_muc_duong_dan_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.danh_muc
    ADD CONSTRAINT danh_muc_duong_dan_key UNIQUE (duong_dan);


--
-- Name: danh_muc danh_muc_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.danh_muc
    ADD CONSTRAINT danh_muc_pkey PRIMARY KEY (id);


--
-- Name: dia_chi_khach_hang dia_chi_khach_hang_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dia_chi_khach_hang
    ADD CONSTRAINT dia_chi_khach_hang_pkey PRIMARY KEY (id);


--
-- Name: don_hang don_hang_ma_don_hang_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.don_hang
    ADD CONSTRAINT don_hang_ma_don_hang_key UNIQUE (ma_don_hang);


--
-- Name: don_hang don_hang_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.don_hang
    ADD CONSTRAINT don_hang_pkey PRIMARY KEY (id);


--
-- Name: failed_jobs failed_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.failed_jobs
    ADD CONSTRAINT failed_jobs_pkey PRIMARY KEY (id);


--
-- Name: failed_jobs failed_jobs_uuid_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.failed_jobs
    ADD CONSTRAINT failed_jobs_uuid_unique UNIQUE (uuid);


--
-- Name: giao_dich_kho giao_dich_kho_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.giao_dich_kho
    ADD CONSTRAINT giao_dich_kho_pkey PRIMARY KEY (id);


--
-- Name: giao_dich_thanh_toan giao_dich_thanh_toan_ma_giao_dich_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.giao_dich_thanh_toan
    ADD CONSTRAINT giao_dich_thanh_toan_ma_giao_dich_unique UNIQUE (ma_giao_dich);


--
-- Name: giao_dich_thanh_toan giao_dich_thanh_toan_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.giao_dich_thanh_toan
    ADD CONSTRAINT giao_dich_thanh_toan_pkey PRIMARY KEY (id);


--
-- Name: gio_hang gio_hang_id_khach_hang_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gio_hang
    ADD CONSTRAINT gio_hang_id_khach_hang_key UNIQUE (id_khach_hang);


--
-- Name: gio_hang gio_hang_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gio_hang
    ADD CONSTRAINT gio_hang_pkey PRIMARY KEY (id);


--
-- Name: hinh_anh_san_pham hinh_anh_san_pham_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hinh_anh_san_pham
    ADD CONSTRAINT hinh_anh_san_pham_pkey PRIMARY KEY (id);


--
-- Name: hoa_don hoa_don_id_don_hang_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hoa_don
    ADD CONSTRAINT hoa_don_id_don_hang_key UNIQUE (id_don_hang);


--
-- Name: hoa_don hoa_don_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hoa_don
    ADD CONSTRAINT hoa_don_pkey PRIMARY KEY (id);


--
-- Name: hoa_don hoa_don_so_hoa_don_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hoa_don
    ADD CONSTRAINT hoa_don_so_hoa_don_key UNIQUE (so_hoa_don);


--
-- Name: job_batches job_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_batches
    ADD CONSTRAINT job_batches_pkey PRIMARY KEY (id);


--
-- Name: jobs jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_pkey PRIMARY KEY (id);


--
-- Name: khach_hang khach_hang_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.khach_hang
    ADD CONSTRAINT khach_hang_email_key UNIQUE (email);


--
-- Name: khach_hang khach_hang_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.khach_hang
    ADD CONSTRAINT khach_hang_pkey PRIMARY KEY (id);


--
-- Name: khach_hang khach_hang_so_dien_thoai_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.khach_hang
    ADD CONSTRAINT khach_hang_so_dien_thoai_key UNIQUE (so_dien_thoai);


--
-- Name: khuyen_mai khuyen_mai_ma_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.khuyen_mai
    ADD CONSTRAINT khuyen_mai_ma_key UNIQUE (ma);


--
-- Name: khuyen_mai khuyen_mai_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.khuyen_mai
    ADD CONSTRAINT khuyen_mai_pkey PRIMARY KEY (id);


--
-- Name: lich_su_trang_thai_don_hang lich_su_trang_thai_don_hang_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lich_su_trang_thai_don_hang
    ADD CONSTRAINT lich_su_trang_thai_don_hang_pkey PRIMARY KEY (id);


--
-- Name: lo_hang lo_hang_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lo_hang
    ADD CONSTRAINT lo_hang_pkey PRIMARY KEY (id);


--
-- Name: migrations migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.migrations
    ADD CONSTRAINT migrations_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (email);


--
-- Name: personal_access_tokens personal_access_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_access_tokens
    ADD CONSTRAINT personal_access_tokens_pkey PRIMARY KEY (id);


--
-- Name: personal_access_tokens personal_access_tokens_token_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_access_tokens
    ADD CONSTRAINT personal_access_tokens_token_unique UNIQUE (token);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: quan_tri_vien quan_tri_vien_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quan_tri_vien
    ADD CONSTRAINT quan_tri_vien_email_key UNIQUE (email);


--
-- Name: quan_tri_vien quan_tri_vien_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quan_tri_vien
    ADD CONSTRAINT quan_tri_vien_pkey PRIMARY KEY (id);


--
-- Name: quan_tri_vien quan_tri_vien_ten_dang_nhap_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quan_tri_vien
    ADD CONSTRAINT quan_tri_vien_ten_dang_nhap_key UNIQUE (ten_dang_nhap);


--
-- Name: san_pham san_pham_duong_dan_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.san_pham
    ADD CONSTRAINT san_pham_duong_dan_key UNIQUE (duong_dan);


--
-- Name: san_pham san_pham_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.san_pham
    ADD CONSTRAINT san_pham_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: thanh_toan thanh_toan_ma_thanh_toan_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.thanh_toan
    ADD CONSTRAINT thanh_toan_ma_thanh_toan_unique UNIQUE (ma_thanh_toan);


--
-- Name: thanh_toan thanh_toan_payment_link_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.thanh_toan
    ADD CONSTRAINT thanh_toan_payment_link_id_unique UNIQUE (payment_link_id);


--
-- Name: thanh_toan thanh_toan_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.thanh_toan
    ADD CONSTRAINT thanh_toan_pkey PRIMARY KEY (id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: bien_the_san_pham_id_san_pham_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bien_the_san_pham_id_san_pham_idx ON public.bien_the_san_pham USING btree (id_san_pham);


--
-- Name: chi_tiet_don_hang_id_bien_the_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX chi_tiet_don_hang_id_bien_the_idx ON public.chi_tiet_don_hang USING btree (id_bien_the);


--
-- Name: chi_tiet_don_hang_id_don_hang_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX chi_tiet_don_hang_id_don_hang_idx ON public.chi_tiet_don_hang USING btree (id_don_hang);


--
-- Name: chi_tiet_hoa_don_id_hoa_don_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX chi_tiet_hoa_don_id_hoa_don_idx ON public.chi_tiet_hoa_don USING btree (id_hoa_don);


--
-- Name: danh_muc_id_danh_muc_cha_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX danh_muc_id_danh_muc_cha_idx ON public.danh_muc USING btree (id_danh_muc_cha);


--
-- Name: dia_chi_khach_hang_id_khach_hang_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX dia_chi_khach_hang_id_khach_hang_idx ON public.dia_chi_khach_hang USING btree (id_khach_hang);


--
-- Name: don_hang_id_khach_hang_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX don_hang_id_khach_hang_idx ON public.don_hang USING btree (id_khach_hang);


--
-- Name: don_hang_id_khuyen_mai_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX don_hang_id_khuyen_mai_idx ON public.don_hang USING btree (id_khuyen_mai);


--
-- Name: don_hang_id_khuyen_mai_van_chuyen_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX don_hang_id_khuyen_mai_van_chuyen_index ON public.don_hang USING btree (id_khuyen_mai_van_chuyen);


--
-- Name: giao_dich_kho_id_bien_the_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX giao_dich_kho_id_bien_the_idx ON public.giao_dich_kho USING btree (id_bien_the);


--
-- Name: giao_dich_kho_id_don_hang_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX giao_dich_kho_id_don_hang_idx ON public.giao_dich_kho USING btree (id_don_hang);


--
-- Name: giao_dich_kho_id_lo_hang_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX giao_dich_kho_id_lo_hang_idx ON public.giao_dich_kho USING btree (id_lo_hang);


--
-- Name: giao_dich_kho_id_quan_tri_vien_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX giao_dich_kho_id_quan_tri_vien_idx ON public.giao_dich_kho USING btree (id_quan_tri_vien);


--
-- Name: giao_dich_thanh_toan_id_thanh_toan_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX giao_dich_thanh_toan_id_thanh_toan_index ON public.giao_dich_thanh_toan USING btree (id_thanh_toan);


--
-- Name: hinh_anh_san_pham_id_san_pham_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX hinh_anh_san_pham_id_san_pham_idx ON public.hinh_anh_san_pham USING btree (id_san_pham);


--
-- Name: hoa_don_id_quan_tri_vien_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX hoa_don_id_quan_tri_vien_idx ON public.hoa_don USING btree (id_quan_tri_vien);


--
-- Name: idx_chi_tiet_gio_hang_bien_the; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chi_tiet_gio_hang_bien_the ON public.chi_tiet_gio_hang USING btree (id_bien_the);


--
-- Name: idx_danh_gia_san_pham; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_danh_gia_san_pham ON public.danh_gia USING btree (id_san_pham);


--
-- Name: jobs_queue_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX jobs_queue_index ON public.jobs USING btree (queue);


--
-- Name: lich_su_trang_thai_don_hang_id_don_hang_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX lich_su_trang_thai_don_hang_id_don_hang_idx ON public.lich_su_trang_thai_don_hang USING btree (id_don_hang);


--
-- Name: lich_su_trang_thai_don_hang_id_quan_tri_vien_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX lich_su_trang_thai_don_hang_id_quan_tri_vien_idx ON public.lich_su_trang_thai_don_hang USING btree (id_quan_tri_vien);


--
-- Name: lo_hang_id_bien_the_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX lo_hang_id_bien_the_idx ON public.lo_hang USING btree (id_bien_the);


--
-- Name: personal_access_tokens_expires_at_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX personal_access_tokens_expires_at_index ON public.personal_access_tokens USING btree (expires_at);


--
-- Name: personal_access_tokens_tokenable_type_tokenable_id_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX personal_access_tokens_tokenable_type_tokenable_id_index ON public.personal_access_tokens USING btree (tokenable_type, tokenable_id);


--
-- Name: san_pham_id_danh_muc_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX san_pham_id_danh_muc_idx ON public.san_pham USING btree (id_danh_muc);


--
-- Name: sessions_last_activity_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sessions_last_activity_index ON public.sessions USING btree (last_activity);


--
-- Name: sessions_user_id_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sessions_user_id_index ON public.sessions USING btree (user_id);


--
-- Name: thanh_toan_active; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX thanh_toan_active ON public.thanh_toan USING btree (id_don_hang) WHERE ((trang_thai)::text = ANY ((ARRAY['PENDING'::character varying, 'PAID'::character varying])::text[]));


--
-- Name: thanh_toan_id_don_hang_id_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX thanh_toan_id_don_hang_id_index ON public.thanh_toan USING btree (id_don_hang, id);


--
-- Name: thanh_toan_trang_thai_ngay_cap_nhat_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX thanh_toan_trang_thai_ngay_cap_nhat_index ON public.thanh_toan USING btree (trang_thai, ngay_cap_nhat);


--
-- Name: bien_the_san_pham bien_the_san_pham_id_san_pham_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bien_the_san_pham
    ADD CONSTRAINT bien_the_san_pham_id_san_pham_fkey FOREIGN KEY (id_san_pham) REFERENCES public.san_pham(id);


--
-- Name: chi_tiet_don_hang chi_tiet_don_hang_id_bien_the_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_don_hang
    ADD CONSTRAINT chi_tiet_don_hang_id_bien_the_fkey FOREIGN KEY (id_bien_the) REFERENCES public.bien_the_san_pham(id);


--
-- Name: chi_tiet_don_hang chi_tiet_don_hang_id_don_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_don_hang
    ADD CONSTRAINT chi_tiet_don_hang_id_don_hang_fkey FOREIGN KEY (id_don_hang) REFERENCES public.don_hang(id);


--
-- Name: chi_tiet_gio_hang chi_tiet_gio_hang_id_bien_the_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_gio_hang
    ADD CONSTRAINT chi_tiet_gio_hang_id_bien_the_fkey FOREIGN KEY (id_bien_the) REFERENCES public.bien_the_san_pham(id);


--
-- Name: chi_tiet_gio_hang chi_tiet_gio_hang_id_gio_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_gio_hang
    ADD CONSTRAINT chi_tiet_gio_hang_id_gio_hang_fkey FOREIGN KEY (id_gio_hang) REFERENCES public.gio_hang(id) ON DELETE CASCADE;


--
-- Name: chi_tiet_hoa_don chi_tiet_hoa_don_id_chi_tiet_don_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_hoa_don
    ADD CONSTRAINT chi_tiet_hoa_don_id_chi_tiet_don_hang_fkey FOREIGN KEY (id_chi_tiet_don_hang) REFERENCES public.chi_tiet_don_hang(id);


--
-- Name: chi_tiet_hoa_don chi_tiet_hoa_don_id_hoa_don_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chi_tiet_hoa_don
    ADD CONSTRAINT chi_tiet_hoa_don_id_hoa_don_fkey FOREIGN KEY (id_hoa_don) REFERENCES public.hoa_don(id);


--
-- Name: danh_gia danh_gia_id_khach_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.danh_gia
    ADD CONSTRAINT danh_gia_id_khach_hang_fkey FOREIGN KEY (id_khach_hang) REFERENCES public.khach_hang(id);


--
-- Name: danh_gia danh_gia_id_san_pham_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.danh_gia
    ADD CONSTRAINT danh_gia_id_san_pham_fkey FOREIGN KEY (id_san_pham) REFERENCES public.san_pham(id);


--
-- Name: danh_muc danh_muc_id_danh_muc_cha_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.danh_muc
    ADD CONSTRAINT danh_muc_id_danh_muc_cha_fkey FOREIGN KEY (id_danh_muc_cha) REFERENCES public.danh_muc(id);


--
-- Name: dia_chi_khach_hang dia_chi_khach_hang_id_khach_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dia_chi_khach_hang
    ADD CONSTRAINT dia_chi_khach_hang_id_khach_hang_fkey FOREIGN KEY (id_khach_hang) REFERENCES public.khach_hang(id);


--
-- Name: don_hang don_hang_id_khach_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.don_hang
    ADD CONSTRAINT don_hang_id_khach_hang_fkey FOREIGN KEY (id_khach_hang) REFERENCES public.khach_hang(id);


--
-- Name: don_hang don_hang_id_khuyen_mai_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.don_hang
    ADD CONSTRAINT don_hang_id_khuyen_mai_fkey FOREIGN KEY (id_khuyen_mai) REFERENCES public.khuyen_mai(id);


--
-- Name: don_hang don_hang_id_khuyen_mai_van_chuyen_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.don_hang
    ADD CONSTRAINT don_hang_id_khuyen_mai_van_chuyen_fkey FOREIGN KEY (id_khuyen_mai_van_chuyen) REFERENCES public.khuyen_mai(id) ON DELETE RESTRICT;


--
-- Name: giao_dich_kho giao_dich_kho_id_bien_the_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.giao_dich_kho
    ADD CONSTRAINT giao_dich_kho_id_bien_the_fkey FOREIGN KEY (id_bien_the) REFERENCES public.bien_the_san_pham(id);


--
-- Name: giao_dich_kho giao_dich_kho_id_don_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.giao_dich_kho
    ADD CONSTRAINT giao_dich_kho_id_don_hang_fkey FOREIGN KEY (id_don_hang) REFERENCES public.don_hang(id);


--
-- Name: giao_dich_kho giao_dich_kho_id_lo_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.giao_dich_kho
    ADD CONSTRAINT giao_dich_kho_id_lo_hang_fkey FOREIGN KEY (id_lo_hang) REFERENCES public.lo_hang(id);


--
-- Name: giao_dich_kho giao_dich_kho_id_quan_tri_vien_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.giao_dich_kho
    ADD CONSTRAINT giao_dich_kho_id_quan_tri_vien_fkey FOREIGN KEY (id_quan_tri_vien) REFERENCES public.quan_tri_vien(id);


--
-- Name: giao_dich_thanh_toan giao_dich_thanh_toan_id_thanh_toan_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.giao_dich_thanh_toan
    ADD CONSTRAINT giao_dich_thanh_toan_id_thanh_toan_foreign FOREIGN KEY (id_thanh_toan) REFERENCES public.thanh_toan(id) ON DELETE RESTRICT;


--
-- Name: gio_hang gio_hang_id_khach_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gio_hang
    ADD CONSTRAINT gio_hang_id_khach_hang_fkey FOREIGN KEY (id_khach_hang) REFERENCES public.khach_hang(id);


--
-- Name: hinh_anh_san_pham hinh_anh_san_pham_id_san_pham_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hinh_anh_san_pham
    ADD CONSTRAINT hinh_anh_san_pham_id_san_pham_fkey FOREIGN KEY (id_san_pham) REFERENCES public.san_pham(id);


--
-- Name: hoa_don hoa_don_id_don_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hoa_don
    ADD CONSTRAINT hoa_don_id_don_hang_fkey FOREIGN KEY (id_don_hang) REFERENCES public.don_hang(id);


--
-- Name: hoa_don hoa_don_id_quan_tri_vien_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hoa_don
    ADD CONSTRAINT hoa_don_id_quan_tri_vien_fkey FOREIGN KEY (id_quan_tri_vien) REFERENCES public.quan_tri_vien(id);


--
-- Name: lich_su_trang_thai_don_hang lich_su_trang_thai_don_hang_id_don_hang_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lich_su_trang_thai_don_hang
    ADD CONSTRAINT lich_su_trang_thai_don_hang_id_don_hang_fkey FOREIGN KEY (id_don_hang) REFERENCES public.don_hang(id);


--
-- Name: lich_su_trang_thai_don_hang lich_su_trang_thai_don_hang_id_quan_tri_vien_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lich_su_trang_thai_don_hang
    ADD CONSTRAINT lich_su_trang_thai_don_hang_id_quan_tri_vien_fkey FOREIGN KEY (id_quan_tri_vien) REFERENCES public.quan_tri_vien(id);


--
-- Name: lo_hang lo_hang_id_bien_the_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lo_hang
    ADD CONSTRAINT lo_hang_id_bien_the_fkey FOREIGN KEY (id_bien_the) REFERENCES public.bien_the_san_pham(id);


--
-- Name: san_pham san_pham_id_danh_muc_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.san_pham
    ADD CONSTRAINT san_pham_id_danh_muc_fkey FOREIGN KEY (id_danh_muc) REFERENCES public.danh_muc(id);


--
-- Name: thanh_toan thanh_toan_id_don_hang_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.thanh_toan
    ADD CONSTRAINT thanh_toan_id_don_hang_foreign FOREIGN KEY (id_don_hang) REFERENCES public.don_hang(id) ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--



COMMIT;
