# verify.sh LECTURE : 20 frames spread over the finished film -> build/verify.jpg, plus stream and loudness info
cd "$(dirname "$0")/$1" || exit 1
F=$(ls ENEL*.mp4 | head -1); D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F" | tr -d '\r')
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv=p=0 "$F"
rm -rf build/v; mkdir -p build/v
for i in $(seq 0 19); do t=$(awk "BEGIN{print $D*($i+0.55)/20}"); ffmpeg -v error -ss $t -i "$F" -frames:v 1 -vf scale=640:-1 build/v/$(printf %02d $i).png </dev/null & [ $((i%4)) = 3 ] && wait; done; wait
ffmpeg -v error -y -i build/v/%02d.png -vf "tile=4x5:padding=6" -frames:v 1 build/verify.jpg
ffmpeg -hide_banner -nostats -ss 300 -t 60 -i "$F" -vn -af volumedetect -f null - 2>&1 | grep -E 'mean|max'
