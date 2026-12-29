-- Chạy thủ công trên PostgreSQL sau khi xem nội dung bên dưới.
-- Thay mô tả dài và hướng dẫn sử dụng theo đường dẫn sản phẩm. Giữ mô tả ngắn.
-- Nội dung tham khảo cách mô tả sản phẩm và mục đích sử dụng trong HACCP của FAO.
-- Đối chiếu nhãn để xác thực thành phần, khẩu phần, hạn dùng và điều kiện bảo quản.
-- https://www.fao.org/good-hygiene-practices-haccp-toolbox/haccp/steps-2-3-product-description-and-intended-use/en

BEGIN;

ALTER TABLE public.san_pham
    ADD COLUMN IF NOT EXISTS thanh_phan text,
    ADD COLUMN IF NOT EXISTS huong_dan_su_dung text;

WITH noi_dung (duong_dan, mo_ta, thanh_phan, huong_dan_su_dung) AS (
    VALUES
    (
        'khanest-yen-chung-duong-phen',
        'KhaNest yến chưng đường phèn được đóng hũ 70 ml. Danh mục có hũ lẻ, lốc 6 hũ và hộp quà 6 hũ. Ba quy cách phục vụ nhu cầu mua từng phần, dùng chung hoặc biếu tặng. Khi nhận lốc hoặc hộp, nên giữ bao bì ngoài để đối chiếu thông tin lô, hạn dùng và điều kiện bảo quản nếu những thông tin này được in trên bao bì.',
        'Thành phần được nêu trong tên sản phẩm gồm tổ yến và đường phèn. Xem nhãn để biết thành phần đầy đủ và hàm lượng.',
        'Rửa tay và kiểm tra niêm phong trước khi mở. Không dùng hũ nứt, rò rỉ, nắp phồng hoặc đã quá hạn. Dùng thìa sạch để lấy phần cần dùng. Thực hiện theo hướng dẫn trên nhãn về cách dùng và bảo quản trước, sau khi mở.'
    ),
    (
        'khanest-yen-tre-em-taurine-lysine',
        'KhaNest Taurine + Lysine là phiên bản yến chưng dành cho trẻ em, có hũ lẻ và lốc 6 hũ. Nhận biết đúng phiên bản theo tên trên nhãn trước khi chọn cho trẻ. Người chăm sóc cần kiểm tra đối tượng sử dụng, thành phần và cảnh báo trên nhãn để quyết định sản phẩm có phù hợp với trẻ hay không.',
        'Tổ yến, taurine và lysine là các thành phần được nêu trong tên sản phẩm. Xem nhãn để biết danh sách đầy đủ và hàm lượng.',
        'Người lớn rửa tay, kiểm tra nắp hũ và hạn dùng rồi đọc độ tuổi, khẩu phần và lưu ý dị ứng trên nhãn. Dùng dụng cụ sạch để chia phần. Nếu còn sản phẩm sau khi mở, xử lý và bảo quản theo hướng dẫn của đúng phiên bản.'
    ),
    (
        'khanest-yen-tre-em-canxi',
        'KhaNest Canxi là phiên bản yến chưng thuộc dòng dành cho trẻ em. Sản phẩm có hũ lẻ và lốc 6 hũ. Chữ Canxi giúp nhận biết đúng sản phẩm khi đối chiếu với phiên bản Taurine + Lysine. Khi mua theo lốc, giữ nhãn ngoài để tra cứu thành phần, đối tượng sử dụng và thông tin bảo quản nếu cần.',
        'Tổ yến và canxi là các thành phần được nêu trong tên sản phẩm. Dạng canxi, hàm lượng và danh sách đầy đủ xem trên nhãn.',
        'Người lớn kiểm tra nhóm tuổi sử dụng, khẩu phần và cảnh báo trên nhãn trước khi mở hũ. Bỏ qua hũ có nắp hỏng, rò rỉ hoặc quá hạn. Lấy phần dùng bằng dụng cụ sạch và làm theo hướng dẫn bảo quản sau khi mở.'
    ),
    (
        'dtnest-yen-chung-duong-phen',
        'DTNest yến chưng đường phèn được đóng hũ 70 ml. Có hũ bán lẻ, lốc 6 hũ và khay màng co 6 hũ. Màng co và bao bì ngoài dùng để gom nhiều hũ, vì vậy khi mở lốc hoặc khay cần kiểm tra cả tình trạng nắp của hũ sẽ sử dụng. Đối chiếu hạn dùng và điều kiện bảo quản trên nhãn của đúng quy cách.',
        'Thành phần được nêu trong tên sản phẩm gồm tổ yến và đường phèn. Xem nhãn hũ để biết công thức đầy đủ.',
        'Tách hũ khỏi lốc hoặc khay bằng tay sạch. Kiểm tra thân hũ, nắp và hạn dùng trước khi mở. Dùng dụng cụ sạch và tuân theo hướng dẫn sử dụng, bảo quản trên nhãn, kể cả với các hũ còn nguyên trong khay.'
    ),
    (
        'dtnest-hop-qua-yen-duong-phen',
        'Hộp quà DTNest gồm 6 hũ yến chưng đường phèn để biếu tặng hoặc chia từng phần. Khi trao tặng hoặc chia hũ, nên chuyển kèm thông tin về hạn dùng và bảo quản từ bao bì ngoài nếu hũ không in đầy đủ. Kiểm tra hũ bên trong nếu vỏ hộp có dấu hiệu va đập hoặc ẩm ướt.',
        'Tổ yến và đường phèn là các thành phần được nêu cho dòng yến chưng này. Xem nhãn trên từng hũ để biết thành phần đầy đủ.',
        'Mở hộp, đối chiếu hạn dùng và kiểm tra từng hũ. Không dùng hũ bị nứt, rò dịch hoặc mất niêm phong. Thực hiện theo hướng dẫn ghi trên nhãn của hũ hoặc hộp và giữ lại thông tin bảo quản cho các phần còn lại.'
    ),
    (
        'dtnest-yen-tre-em',
        'DTNest yến chưng dòng trẻ em có hũ 70 ml, lốc 6 hũ, khay màng co 6 hũ và hộp quà 6 hũ. Dù chọn kiểu đóng gói nào, cần kiểm tra nhãn của đúng sản phẩm để xác định nhóm tuổi, khẩu phần và lưu ý dị ứng. Giữ bao bì ngoài nếu đó là nơi in hướng dẫn dành cho người chăm sóc.',
        'Tổ yến được nêu trong tên sản phẩm. Xem nhãn để biết đầy đủ các thành phần, hàm lượng và lưu ý dị ứng nếu có.',
        'Người chăm sóc rửa tay, kiểm tra hạn dùng và niêm phong trước khi mở. Đọc nhãn để xác định sản phẩm và khẩu phần phù hợp với trẻ. Chia phần bằng dụng cụ sạch và thực hiện đúng hướng dẫn bảo quản phần còn lại.'
    ),
    (
        'dtnest-yen-khong-duong',
        'DTNest yến chưng không đường có hũ lẻ 70 ml và hộp quà 6 hũ. Cụm từ không đường là tên phiên bản trong danh mục. Khi chọn sản phẩm theo chế độ ăn, hãy kiểm tra bảng thành phần và thông tin dinh dưỡng của đúng bao bì. Hũ lẻ và hộp quà có số lượng khác nhau nên cần đối chiếu hạn dùng của phần sẽ sử dụng.',
        'Tổ yến được nêu trong tên sản phẩm, phiên bản ghi là không đường. Xem nhãn để biết thành phần và thông tin dinh dưỡng đầy đủ.',
        'Đối chiếu tên phiên bản và thông tin dinh dưỡng trên nhãn trước khi dùng. Kiểm tra nắp hũ và hạn sử dụng. Mở bằng tay sạch, lấy phần cần dùng bằng dụng cụ sạch và bảo quản theo nhãn sau khi mở.'
    ),
    (
        'dtnest-yen-tu-vi',
        'DTNest yến chưng đường phèn tứ vị có hũ 70 ml, lốc 6 hũ và hộp quà 6 hũ. Tứ vị là tên để nhận biết phiên bản trong dòng yến chưng đường phèn. Người mua cần đối chiếu danh sách thành phần và thông tin dị ứng của đúng phiên bản, đặc biệt khi chia hũ từ hộp để người khác sử dụng.',
        'Tên sản phẩm nêu tổ yến và đường phèn, với tên phiên bản là tứ vị. Xem nhãn để biết đầy đủ nguyên liệu của phiên bản.',
        'Kiểm tra tên tứ vị, hạn dùng và niêm phong trước khi mở. Đọc bảng thành phần nếu người dùng cần tránh nguyên liệu cụ thể. Dùng dụng cụ sạch và tuân theo hướng dẫn trên nhãn về cách dùng và bảo quản.'
    ),
    (
        'dtnest-yen-dong-trung-ha-thao',
        'DTNest yến chưng đông trùng hạ thảo được bán theo hũ 70 ml, lốc 6 hũ và hộp quà 6 hũ. Tên phiên bản giúp phân biệt với các dòng DTNest khác. Thông tin về thành phần, đối tượng sử dụng nếu được nêu, hạn dùng và bảo quản cần lấy từ nhãn của đúng phiên bản, kể cả khi mua để biếu.',
        'Tổ yến và đông trùng hạ thảo là các thành phần được nêu trong tên sản phẩm. Xem nhãn để biết hàm lượng và công thức đầy đủ.',
        'Đọc thành phần và lưu ý trên nhãn, kiểm tra hạn dùng cùng tình trạng nắp hũ. Dùng dụng cụ sạch khi chia phần. Bảo quản hũ chưa mở và phần còn lại sau khi mở theo hướng dẫn của nhà sản xuất.'
    ),
    (
        'dtnest-sua-yen-tre-em',
        'DTNest sữa yến dành cho trẻ em được giới thiệu là thực phẩm bổ sung, đóng hũ 70 ml. Danh mục có hũ bán lẻ và khay màng co 4 hũ. Trước khi chọn cho trẻ, người chăm sóc cần đọc bảng thành phần, thông tin dị ứng, độ tuổi và hướng dẫn khẩu phần của đúng sản phẩm trên bao bì.',
        'Tên sản phẩm ghi sữa yến. Xem nhãn để xác định nguyên liệu cụ thể, hàm lượng và thông tin dị ứng.',
        'Người lớn đọc nhãn để kiểm tra độ tuổi, khẩu phần và lưu ý dị ứng. Chỉ mở hũ còn nguyên niêm phong và trong hạn dùng. Dùng ly hoặc thìa sạch khi chia phần và làm theo hướng dẫn bảo quản sau khi mở trên nhãn.'
    ),
    (
        'dtnest-yen-tuoi',
        'Yến tươi DTNest được bán theo thố 800 g để chuẩn bị các phần theo nhu cầu. Đây là quy cách khác với các dòng yến chưng đóng hũ. Trước khi chuẩn bị, xác định trên nhãn sản phẩm cần sơ chế hay gia nhiệt như thế nào. Hạn dùng và điều kiện bảo quản phải đối chiếu trên nhãn của thố.',
        'Yến tươi được nêu trong tên sản phẩm. Xem nhãn thố để biết thành phần đầy đủ.',
        'Rửa tay và chuẩn bị dụng cụ sạch trước khi lấy yến. Tách dụng cụ đã tiếp xúc nguyên liệu chưa chế biến khỏi dụng cụ đựng món hoàn chỉnh. Thực hiện các bước chế biến và bảo quản theo nhãn thố, đồng thời kiểm tra hạn dùng trước khi lấy từng phần.'
    ),
    (
        'okinawa-rong-nho-tach-nuoc',
        'Rong nho tách nước Okinawa có hộp 100 g gồm 5 gói, hộp 240 g gồm 12 gói và túi zip 100 g. Quy cách chia gói tiện khi chỉ chuẩn bị một phần. Khi mua, xác định cách hoàn nguyên và bảo quản theo nhãn của đúng quy cách vì hướng dẫn trên hộp hoặc túi là căn cứ để chuẩn bị sản phẩm.',
        'Rong nho là nguyên liệu được nêu trong tên sản phẩm. Xem nhãn của hộp hoặc túi để biết đầy đủ thành phần và thông tin gói đi kèm, nếu có.',
        'Kiểm tra hạn dùng và bao gói trước khi mở. Dùng nước uống an toàn và dụng cụ sạch khi thực hiện các bước rửa hoặc ngâm được ghi trên nhãn. Chỉ chuẩn bị lượng cần dùng và bảo quản các gói chưa mở theo bao bì.'
    ),
    (
        'thach-thanh-rong-nho',
        'Thạch rong nho dạng thanh có hộp 15 cây và hai quy cách theo khối lượng là 500 g và 1.000 g. Nếu chia phần từ cùng một hộp, giữ nhãn để người dùng có thể xem thành phần, hạn dùng và cảnh báo. Đọc hướng dẫn riêng trên bao bì khi chọn thạch cho trẻ nhỏ.',
        'Rong nho được nêu trong tên sản phẩm. Xem nhãn của quy cách đã chọn để biết thành phần và hương vị cụ thể.',
        'Kiểm tra hạn dùng và tình trạng bao gói trước khi mở. Chia phần với tay và dụng cụ sạch. Nếu dùng cho trẻ, làm theo độ tuổi và cảnh báo trên nhãn, có người lớn giám sát. Bảo quản phần còn lại theo bao bì.'
    ),
    (
        'che-yen-chen',
        'Chè yến bán theo chén gồm hai phiên bản ngũ vị và rong nho. Mỗi vị có nhãn riêng để người dùng nhận biết thành phần và kiểm tra lưu ý dị ứng. Khi mua nhiều vị hoặc chia cho nhiều người, giữ nguyên nhãn từng chén để tránh nhầm vị và để đối chiếu hạn dùng, bảo quản.',
        'Tên dòng sản phẩm nêu tổ yến. Rong nho được nêu ở phiên bản chén rong nho. Xem nhãn từng chén để biết công thức của hai phiên bản.',
        'Đọc nhãn của đúng vị, kiểm tra hạn dùng và màng niêm phong trước khi mở. Dùng thìa sạch nếu chia phần. Không dùng chén bị rò rỉ hoặc mất niêm phong và làm theo hướng dẫn bảo quản trên chén.'
    ),
    (
        'hop-che-yen-cao-cap',
        'Hộp chè yến phối vị rong nho và ngũ vị. Hộp 2 chén có một chén mỗi loại, còn hộp Cao cấp và hộp Premium đều có hai chén mỗi loại. Vì mỗi hộp chứa nhiều vị, thông tin thành phần, dị ứng và hạn dùng cần được đối chiếu trên nhãn của chén được chọn.',
        'Hộp gồm chè yến phiên bản rong nho và ngũ vị. Xem nhãn của từng chén để biết đầy đủ thành phần của từng loại.',
        'Kiểm tra nhãn, hạn dùng và niêm phong của từng chén khi chia hộp. Giữ nhãn đúng vị cùng phần đem biếu hoặc chia cho người khác. Dùng thìa sạch khi mở chén và bảo quản theo nhãn của từng loại.'
    ),
    (
        'thach-mem-rong-nho-4-vi',
        'Thạch mềm rong nho được phối bốn vị trong một hộp. Quy cách này thuận tiện khi muốn thử hoặc chia nhiều vị. Vì thành phần có thể khác theo vị, cần đối chiếu bảng thành phần và cảnh báo trên đúng bao bì, nhất là khi chia cho người cần tránh một nguyên liệu hoặc khi dùng cho trẻ.',
        'Rong nho được nêu trong tên sản phẩm. Xem nhãn hộp để biết các hương vị, thành phần từng vị và thông tin dị ứng nếu có.',
        'Kiểm tra hạn dùng và bao gói của phần đã chọn. Chia bằng tay hoặc dụng cụ sạch. Nếu dùng cho trẻ, tuân theo độ tuổi và cảnh báo trên nhãn, có người lớn giám sát. Giữ nhãn để đối chiếu khi bảo quản phần còn lại.'
    ),
    (
        'baby-joy-nuoc-trai-cay-yen-sao-rong-nho',
        'Baby Joy nước trái cây yến sào rong nho có năm lựa chọn theo hộp gồm dâu, dưa lưới, xoài, vải và việt quất. Mỗi quy cách trong danh mục tương ứng với một vị. Khi mua nhiều vị, đối chiếu tên trên hộp và đọc bảng thành phần, hạn dùng cùng điều kiện bảo quản của vị sẽ sử dụng.',
        'Tên sản phẩm nêu nước trái cây, yến sào và rong nho. Xem nhãn của đúng vị để biết nguyên liệu, hàm lượng và thành phần đầy đủ.',
        'Kiểm tra hộp còn nguyên, không phồng, móp rách hoặc rò rỉ, và sản phẩm còn hạn trước khi mở. Dùng ly sạch nếu chia phần. Thực hiện hướng dẫn trên bao bì của đúng vị về cách dùng và bảo quản sau khi mở.'
    )
),
thay_doi AS (
    UPDATE public.san_pham AS p
    SET mo_ta = n.mo_ta,
        thanh_phan = CASE
            WHEN coalesce(p.thanh_phan, '') !~ '[^[:space:]]' THEN n.thanh_phan
            ELSE p.thanh_phan
        END,
        huong_dan_su_dung = n.huong_dan_su_dung,
        ngay_cap_nhat = CURRENT_TIMESTAMP
    FROM noi_dung AS n
    WHERE p.duong_dan = n.duong_dan
      AND (
          p.mo_ta IS DISTINCT FROM n.mo_ta
          OR coalesce(p.thanh_phan, '') !~ '[^[:space:]]'
          OR p.huong_dan_su_dung IS DISTINCT FROM n.huong_dan_su_dung
      )
    RETURNING p.duong_dan
)
SELECT
    (SELECT count(*) FROM noi_dung) AS so_san_pham_trong_file,
    (SELECT count(*) FROM noi_dung AS n JOIN public.san_pham AS p USING (duong_dan)) AS so_san_pham_khop,
    (SELECT count(*) FROM thay_doi) AS so_san_pham_da_cap_nhat;

COMMIT;
