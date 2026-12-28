// The text beside the box sets its width, so wait for the font before measuring.
await document.fonts.load('1em "Redaction 10"');

const box = document.getElementById("heart-rate");
const width = box.clientWidth;
const height = box.clientHeight;

const svg = d3
  .select(box)
  .append("svg")
  .attr("width", width)
  .attr("height", height);

// svg
//   .append("circle")
//   .attr("cx", width / 2)
//   .attr("cy", height / 2)
//   .attr("r", height / 3);

const data = (await d3.json("/api/heart-rate")).map((d) => ({
  time: new Date(d.time),
  bpm: d.bpm,
}));

const x = d3.scaleUtc(
  d3.extent(data, (d) => d.time),
  [0, width],
);

// Declare the y (vertical position) scale.
const y = d3.scaleLinear(
  d3.extent(data, (d) => d.bpm),
  [height, 0],
);

const line = d3
  .line()
  .x((d) => x(d.time))
  .y((d) => y(d.bpm));

svg
  .append("path")
  .attr("fill", "none")
  .attr("stroke", "black")
  .attr("stroke-width", 1)
  .attr("d", line(data));
