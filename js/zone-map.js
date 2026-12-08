/* ==========================================================================
   zone-map.js — карта зоны выезда
   Leaflet, границы городов из assets/zones.js.
   ========================================================================== */

(function (Dipol) {
  "use strict";

  /* --- Карта зоны обслуживания -------------------------------------------
     Границы городов приходят из assets/zones.js (данные OpenStreetMap,
     упрощённые до нескольких сотен точек). Клик по чипу или по городу —
     перелёт и подсветка. Колесо мыши зумит карту.
     ---------------------------------------------------------------------- */

  var zoneMapEl = document.getElementById("zone-map");
  var zoneShapes = window.ZONE_SHAPES || [];

  /* Рамка панорамы — границы России, минимальный зум 5.
     Дальше страны карта не уезжает, и весь мир не увидеть. */
  var ZONE_BOUNDS = [[41.0, 19.0], [82.0, 180.0]];

  /* Границы из OSM приходят нарезанными на несколько колец: главный контур
     города плюс мелкие обрывки — куски соседних кварталов, острова и мусор
     упрощения. На карте они висят точками-огрызками рядом с городом, поэтому
     всё, что меньше 2% площади главного кольца, не рисуем. */
  var FRAGMENT_SHARE = 0.02;

  /* Площадь кольца по формуле шнуровки; точки приходят как [широта, долгота]. */
  var ringArea = function (ring) {
    var sum = 0;
    for (var i = 0; i < ring.length; i += 1) {
      var a = ring[i];
      var b = ring[(i + 1) % ring.length];
      sum += a[1] * b[0] - b[1] * a[0];
    }
    return Math.abs(sum) / 2;
  };

  var withoutFragments = function (rings) {
    var areas = rings.map(ringArea);
    var biggest = Math.max.apply(null, areas);
    return rings.filter(function (ring, index) {
      return areas[index] >= biggest * FRAGMENT_SHARE;
    });
  };

  if (zoneMapEl && window.L && zoneShapes.length) {
    var zoneMap = L.map(zoneMapEl, {
      scrollWheelZoom: true,
      zoomControl: true,
      minZoom: 5,
      maxBounds: ZONE_BOUNDS,
      maxBoundsViscosity: 1.0
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      minZoom: 5,
      maxZoom: 13,
      attribution: "© OpenStreetMap"
    }).addTo(zoneMap);

    var chipsBox = document.getElementById("zone-chips");
    var layers = [];

    var setActiveCity = function (index, withLabel) {
      layers.forEach(function (layer, i) {
        var active = i === index;
        layer.setStyle({
          weight: active ? 3 : 2,
          fillOpacity: active ? 0.42 : 0.16,
          opacity: active ? 1 : 0.9
        });
        if (active) {
          layer.bringToFront();
          if (withLabel !== false) layer.openTooltip();
        } else {
          layer.closeTooltip();
        }
      });

      if (!chipsBox) return;
      chipsBox.querySelectorAll(".zone__chip").forEach(function (chip, i) {
        chip.classList.toggle("is-active", i === index);
      });
    };

    var focusCity = function (index) {
      setActiveCity(index, true);
      zoneMap.flyToBounds(layers[index].getBounds(), {
        padding: [24, 24],
        maxZoom: 12,
        duration: 0.8
      });
    };

    zoneShapes.forEach(function (city, i) {
      var layer = L.polygon(withoutFragments(city.rings), {
        color: city.color,
        weight: 2,
        fillColor: city.color,
        fillOpacity: 0.16,
        lineJoin: "round"
      }).addTo(zoneMap);

      layer.bindTooltip(city.name, { sticky: true, className: "zone__label" });

      layer.on("mouseover", function () {
        setActiveCity(i, false);
      });

      layer.on("click", function () {
        focusCity(i);
      });

      layers.push(layer);

      if (chipsBox) {
        var chip = document.createElement("button");
        chip.type = "button";
        chip.className = "zone__chip";
        chip.textContent = city.name;
        chip.addEventListener("click", function () {
          focusCity(i);
        });
        chipsBox.appendChild(chip);
      }
    });

    /* Стартуем на Перми: первый город в списке. Остальные города
       остаются на карте — до них можно доехать чипом или мышкой. */
    zoneMap.fitBounds(layers[0].getBounds(), { padding: [22, 22], maxZoom: 12 });
    setActiveCity(0, true);

    window.addEventListener("resize", function () {
      zoneMap.invalidateSize();
    });

    /* Карта тянется вместе с колонкой, когда форма растёт от ошибок —
       Leaflet нужно сообщать новый размер, иначе остаются серые поля. */
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(function () {
        zoneMap.invalidateSize();
      }).observe(zoneMapEl);
    }
  }
})(window.Dipol);
