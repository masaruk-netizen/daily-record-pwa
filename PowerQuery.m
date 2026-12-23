// OneDrive同期済みの daily.csv の実際のパスに変更してください。
let
    Source = Csv.Document(File.Contents("C:\Users\YOURNAME\OneDrive\複視\AppData\daily.csv"), [Delimiter=",", Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    Types = Table.TransformColumnTypes(Headers, {{"ID", type text}, {"日付", type date}, {"記録時点", type text}, {"複視程度", Int64.Type}, {"視線", type text}, {"片眼遮蔽", type text}, {"服薬", type text}, {"副作用", type text}, {"メモ", type text}, {"更新日時", type text}}, "ja-JP")
in
    Types
