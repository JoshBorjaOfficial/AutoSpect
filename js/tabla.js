$(function () {
    // Campos del catálogo y etiquetas de la ficha técnica.
    const campos = [
        'id', 'marca', 'modelo', 'anio', 'categoria', 'motor',
        'propulsion', 'potencia', 'torque', 'transmision',
        'traccion', 'velocidad', 'aceleracion', 'precio'
    ];

    const etiquetas = [
        'ID', 'Marca', 'Modelo', 'Año', 'Categoría', 'Motor',
        'Propulsión', 'Potencia (HP)', 'Torque (Nm)', 'Transmisión',
        'Tracción', 'Velocidad (km/h)', '0–100 (s)', 'Precio MXN'
    ];

    const moneda = n => new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN',
        maximumFractionDigits: 0
    }).format(n);

    // Configuración de DataTables y carga del JSON.
    const tabla = $('#autos').DataTable({
        ajax: {
            url: 'datos/autos.json',
            error: function () {
                $('#estado').text('No se pudo cargar el JSON. Abre la página desde el servidor local.');
            }
        },
        scrollX: true,
        pageLength: 10,
        lengthMenu: [5, 10, 20, 24],
        order: [[1, 'asc']],
        columns: campos.map(data => ({ data })),
        columnDefs: [
            {
                targets: 13,
                render: (d, t) => t === 'display' ? moneda(d) : d
            },
            {
                targets: 6,
                render: (d, t) => t === 'display'
                    ? $('<span>').addClass('pill').text(d).prop('outerHTML')
                    : d
            }
        ],
        language: {
            search: 'Buscar:',
            lengthMenu: 'Mostrar _MENU_ registros',
            info: 'Mostrando _START_ a _END_ de _TOTAL_ vehículos',
            infoEmpty: 'Sin registros',
            infoFiltered: '(de _MAX_ vehículos)',
            zeroRecords: 'No se encontraron coincidencias',
            emptyTable: 'No hay datos',
            loadingRecords: 'Cargando catálogo...',
            paginate: {
                first: 'Primera',
                last: 'Última',
                next: 'Siguiente',
                previous: 'Anterior'
            }
        },
        initComplete: function () {
            const datos = this.api().rows().data().toArray();
            $('#total').text(datos.length);
            $('#marcas').text(new Set(datos.map(d => d.marca)).size);
            $('#potencia').text(datos.length ? Math.max(...datos.map(d => d.potencia)) : '—');

            ['marca', 'propulsion'].forEach(campo => {
                const valores = [...new Set(datos.map(d => d[campo]))].sort();
                valores.forEach(valor => {
                    $('#' + campo).append($('<option>').val(valor).text(valor));
                });
            });

            $('#resultados').text(datos.length);
        }
    });

    // Filtros e indicadores.
    tabla.on('draw', () => {
        $('#resultados').text(tabla.rows({ search: 'applied' }).count());
    });

    $('#marca').on('change', function () {
        tabla.column(1).search(this.value, { exact: true }).draw();
    });

    $('#propulsion').on('change', function () {
        tabla.column(6).search(this.value, { exact: true }).draw();
    });

    $('#reset').on('click', () => {
        $('#marca,#propulsion').val('');
        tabla.search('').columns().search('');
        tabla.order([[1, 'asc']]).page.len(10).draw();
    });

    // Ficha técnica y tema visual.
    $('#autos tbody').on('click', 'tr', function () {
        const auto = tabla.row(this).data();
        if (!auto) return;

        $('#nombreAuto').text(auto.marca + ' ' + auto.modelo);
        $('#detalle').empty();

        campos.forEach((campo, i) => {
            const valor = campo === 'precio' ? moneda(auto[campo]) : auto[campo];
            $('#detalle').append(
                $('<div>').append(
                    $('<small>').text(etiquetas[i]),
                    $('<strong>').text(valor)
                )
            );
        });

        document.getElementById('ficha').showModal();
    });

    $('#cerrar').on('click', () => {
        document.getElementById('ficha').close();
    });

    $('#tema').on('click', () => {
        document.body.classList.toggle('light');
        tabla.columns.adjust();
    });

    // Exportación de los resultados filtrados.
    $('#exportar').on('click', () => {
        const escapar = v => '"' + String(v).replace(/"/g, '""') + '"';
        const filas = [
            etiquetas,
            ...tabla.rows({ search: 'applied', order: 'applied' })
                .data().toArray().map(d => campos.map(c => d[c]))
        ];
        const contenido = '\uFEFF' + filas.map(f => f.map(escapar).join(',')).join('\r\n');
        const archivo = new Blob([contenido], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(archivo);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'autospec.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
});
